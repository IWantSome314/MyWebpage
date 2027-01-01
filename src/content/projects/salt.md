---
title: Salt
description: Setting up SaltStack within my homelab to manage my servers
date: 2026-06-02
category: salt
images: ["/salt-01.png", "/salt-02.png"]
tech: ["SaltStack", "Scripting", "Management"]
---

Salt is a management tool similar to Ansible. The key difference is that Salt has 'minions' and 'masters'. It can be set up with Salt states that are applied to the minions from a defined master. Salt is my most used tool for managing Linux. This is how I will keep the servers in my homelab consistent over time, and it allows me to make global changes.

## Goals

- Setting up my servers as minions to talk to the master
- Keeping my Salt states in Git, so a push is all it takes to make a change
- Setting up a testing environment with GitFS, so I can try changes on a branch before they go live
- Creating a top file for managed states, either targeted or global
- Setting custom grains
- Managed local firewall
- Managed sshd config
- Managed sudoers file

## Adding the Salt repo

Every machine needs the Salt repo first, whether it will be the master or a minion. I use Salt `3008.*`, which is the current LTS version. Pinning it means I still get fixes, but a normal update can't jump to a new major version. The full guide is in the [Salt project docs](https://docs.saltproject.io/salt/install-guide/en/latest/).

On Debian and Ubuntu, which most of my servers run:

```sh
# Make sure the keyrings folder exists
sudo mkdir -m 755 -p /etc/apt/keyrings

# Download the public key
curl -fsSL https://packages.broadcom.com/artifactory/api/security/keypair/SaltProjectKey/public | gpg --dearmor | sudo tee /etc/apt/keyrings/salt-archive-keyring.pgp > /dev/null

# Add the repo
curl -fsSL https://github.com/saltstack/salt-install-guide/releases/latest/download/salt.sources | sudo tee /etc/apt/sources.list.d/salt.sources

# Pin Salt to 3008.*
echo 'Package: salt-*
Pin: version 3008.*
Pin-Priority: 1001' | sudo tee /etc/apt/preferences.d/salt-pin-1001

sudo apt-get update
```

On Rocky and other Red Hat family servers, there is a separate repo for each version, so pinning means only turning on the 3008 one:

```sh
# Add the repo
curl -fsSL https://github.com/saltstack/salt-install-guide/releases/latest/download/salt.repo | sudo tee /etc/yum.repos.d/salt.repo

# Only use the 3008 LTS repo
sudo dnf install dnf-plugins-core
sudo dnf config-manager --set-disabled 'salt-repo-*'
sudo dnf config-manager --set-enabled salt-repo-3008-lts
sudo dnf clean expire-cache
```

## Setting up the master

Only one server needs the master package:

```sh
# Debian and Ubuntu
sudo apt-get install salt-master

# Rocky
sudo dnf install salt-master

# Start it now and on every boot
sudo systemctl enable --now salt-master
```

Minions connect to the master on TCP ports 4505 and 4506, so those need to be open on the master's firewall. Nothing needs opening on the minions.

Upgrade the master before the minions, as a minion shouldn't be on a newer version than its master.

## Setting up minions

A minion only needs the minion package:

```sh
# Debian and Ubuntu
sudo apt-get install salt-minion

# Rocky
sudo dnf install salt-minion

# Start it now and on every boot
sudo systemctl enable --now salt-minion
```

The next step is pointing it to the master. The config for this is held in `/etc/salt/minion`. In this file, set `master: your-master-name`, using your master's hostname or IP address. Mine is called `slt-01`, and you can overwrite the whole file like I have done below.

```
root@radarr:~# echo "master: slt-01" > /etc/salt/minion
root@radarr:~# systemctl restart salt-minion
```

Next, you will need to accept the minion's key on the master. `-A` will accept all pending keys. To accept just one, you can run `salt-key -a "minion fqdn"`.

```
salt-key -A
```

To check the minion is talking to the master:

```sh
salt '*' test.ping
```

## Setting up GitFS

By default, the master reads its states from a local folder. With GitFS, it reads them straight from a Git repo instead. I can make a change on my laptop and push it, without needing to log in to the master.

### Giving the master access

If the repo is private, a read-only SSH deploy key means there is no password sitting in the config. The Salt packages run the master as the `salt` user, so the key has to belong to that user:

```sh
sudo mkdir -p /etc/salt/gitfs
sudo ssh-keygen -t ed25519 -N '' -C 'salt-master gitfs' -f /etc/salt/gitfs/id_ed25519
sudo chown -R salt:salt /etc/salt/gitfs
sudo chmod 700 /etc/salt/gitfs
```

Print the public half, then add it in GitLab under **Settings > Repository > Deploy keys**. Leave write access off, as the master only needs to read.

```sh
sudo cat /etc/salt/gitfs/id_ed25519.pub
```

Connect once as the `salt` user. This tests the key and saves the Git server's host key. Check the fingerprint is right before saying yes.

```sh
sudo -H -u salt ssh -T -i /etc/salt/gitfs/id_ed25519 git@gitlab.example.com
```

### Pointing Salt at the repo

Create `/etc/salt/master.d/gitfs.conf`, with your own Git server and repo:

```yaml
fileserver_backend:
  - git

gitfs_provider: pygit2

gitfs_remotes:
  - git@gitlab.example.com:homelab/salt-states.git

gitfs_pubkey: /etc/salt/gitfs/id_ed25519.pub
gitfs_privkey: /etc/salt/gitfs/id_ed25519

# Salt looks for a branch called master unless you tell it otherwise
gitfs_base: main

# Branches the minions can use
gitfs_saltenv_whitelist:
  - base
  - dev
```

Then restart the master and check it can see the files in the repo:

```sh
sudo systemctl restart salt-master
sudo salt-run fileserver.update
sudo salt-run fileserver.file_list
```

The master checks the repo for changes about once a minute, so `fileserver.update` is only for when I don't want to wait.

### Testing on a branch

Salt treats each branch as its own environment. `main` is the live one, which Salt calls `base`. I can push a change to a `dev` branch and try it on one server before it goes anywhere else:

```sh
# See what would change
sudo salt 'radarr*' state.apply saltenv=dev test=True

# Apply it
sudo salt 'radarr*' state.apply saltenv=dev
```

Once it works, I merge it into `main`.

## Choosing what each server gets

The top file, `top.sls`, sits at the root of the repo and decides which states go to which servers. `*` means every server, and anything else can be matched by name or by grains, which are facts Salt already knows about a server, such as its OS.

This is a shortened version of mine:

```yaml
base:
  '*':
    - default.network.dns
    - default.account.ssh
    - default.account.sudo
    - default.patching
    - default.minion.highstate

  'gitlab*':
    - default.network.firewall
    - firewall-rules.internal-http
```

The names match the folders in the repo, so `default.patching` is `default/patching/init.sls`. To see what a server will get:

```sh
sudo salt 'radarr*' state.show_top
```

## Managing DNS

All my servers use Pi-hole for DNS, with `home.lab` as the search domain so short names like `radarr` work. My first version wrote `/etc/resolv.conf` on every server, which clashed with whatever was already managing that file.

Each OS handles DNS differently, so `default/network/dns/init.sls` picks the right state:

```jinja
include:
{% if grains['os_family'] == 'RedHat' %}
  - .network-manager
{% elif grains['os'] == 'Debian' %}
  - .resolv-conf
{% elif grains['os'] == 'Ubuntu' %}
  - .resolved
{% endif %}
```

This checks `os` for Debian and Ubuntu, because `os_family` says Debian for both. In the examples below, swap `10.0.0.53` for your own DNS server.

### Rocky: NetworkManager

```yaml
networkmanager_dns:
  file.managed:
    - name: /etc/NetworkManager/conf.d/90-dns.conf
    - user: root
    - group: root
    - mode: '0644'
    - contents: |
        # Managed by Salt
        [global-dns]
        searches=home.lab

        [global-dns-domain-*]
        servers=10.0.0.53

networkmanager_service:
  service.running:
    - name: NetworkManager
    - enable: True
    - reload: True
    - watch:
      - file: networkmanager_dns
```

`watch` reloads NetworkManager only when the file changes.

### Debian: resolv.conf

Most of my Debian servers are Proxmox LXC containers. Proxmox writes `/etc/resolv.conf` itself each time a container starts, unless it finds an ignore file:

```yaml
pve_ignore_resolv_conf:
  file.managed:
    - name: /etc/.pve-ignore.resolv.conf
    - contents: '# Managed by Salt'

resolv_conf:
  file.managed:
    - name: /etc/resolv.conf
    - contents: |
        # Managed by Salt
        search home.lab
        nameserver 10.0.0.53
```

### Ubuntu: systemd-resolved

Ubuntu uses systemd-resolved, and `/etc/resolv.conf` should be a link to it. This sets up resolved first, then the link, so DNS keeps working throughout:

```yaml
pve_ignore_resolv_conf:
  file.managed:
    - name: /etc/.pve-ignore.resolv.conf
    - contents: '# Managed by Salt'

resolved_dns:
  file.managed:
    - name: /etc/systemd/resolved.conf.d/90-dns.conf
    - makedirs: True
    - user: root
    - group: root
    - mode: '0644'
    - contents: |
        # Managed by Salt
        [Resolve]
        DNS=10.0.0.53
        Domains=home.lab ~.

resolved_service:
  service.running:
    - name: systemd-resolved
    - enable: True
    - watch:
      - file: resolved_dns

resolv_conf_symlink:
  file.symlink:
    - name: /etc/resolv.conf
    - target: /run/systemd/resolve/stub-resolv.conf
    - force: True
    - require:
      - file: pve_ignore_resolv_conf
      - service: resolved_service
```

The `~.` sends every lookup to that DNS server, not just the `home.lab` ones.

Before using this everywhere, check for servers where something else manages DNS, such as Tailscale or a VPN. Salt and the other tool would keep overwriting each other.

## Managing the local firewall

Each server has its own firewall, using nftables. The base rules in `default/network/firewall/init.sls` block everything coming in except what I allow.

First, it installs nftables and creates a table and a chain to hold the rules:

```yaml
install_nft:
  pkg.installed:
    - name: nftables

create_nft_table:
  nftables.table_present:
    - name: salt_firewall
    - family: ipv4

create_nft_input_chain:
  nftables.chain_present:
    - name: input
    - table: salt_firewall
    - family: ipv4
    - table_type: filter
    - hook: input
    - priority: 0
    - require:
      - nftables: create_nft_table
```

Then it allows the server to talk to itself, and lets replies back in for connections it started:

```yaml
allow_loopback:
  nftables.append:
    - table: salt_firewall
    - chain: input
    - family: ipv4
    - if: lo
    - jump: accept
    - save: True
    - onchanges:
      - nftables: create_nft_table

allow_established:
  nftables.append:
    - table: salt_firewall
    - chain: input
    - family: ipv4
    - match: state
    - connstate: established,related
    - jump: accept
    - save: True
    - onchanges:
      - nftables: create_nft_table
```

The `onchanges` matters here. Salt doesn't recognise these two rules once they are in place, so without it, every highstate would add them again.

SSH is only allowed from my own network. Swap the address for yours:

```yaml
allow_internal_ssh:
  nftables.append:
    - table: salt_firewall
    - chain: input
    - family: ipv4
    - proto: tcp
    - dport: 22
    - saddr: 10.0.0.0/24
    - match: state
    - connstate: new
    - jump: accept
    - save: True
```

Dropping everything else comes last. If it came first, it could cut off my own connection before SSH was allowed:

```yaml
input_default_drop:
  nftables.set_policy:
    - table: salt_firewall
    - chain: input
    - family: ipv4
    - policy: drop
    - save: True
```

These rules only cover IPv4, so a server with a public IPv6 address needs its own set.

### Opening ports for one server

Anything extra goes in its own small file in `firewall-rules`, and the top file decides which servers get it. This is the one for my Minecraft server:

```yaml
minecraft-nft-rule:
  nftables.append:
    - table: salt_firewall
    - chain: input
    - family: ipv4
    - proto: tcp
    - dport: 25565
    - match: state
    - connstate: new
    - jump: accept
    - save: True
```

`firewall-rules/internal-http.sls` does the same for ports 80 and 443, but only from my own network. That way, the base rules stay the same everywhere, and I can see what each server has open from the top file.

## Patching

My servers are a mix of Debian and Red Hat family, and each has its own tool for automatic updates. `default/patching/init.sls` checks the OS and includes the right state:

```jinja
include:
{% if grains['os_family'] == 'RedHat' %}
  - .dnf-automatic
{% elif grains['os_family'] == 'Debian' %}
  - .unattended_upgrades
{% endif %}
```

The `if` is Jinja, which Salt runs first, before it reads the file as YAML. The dot at the start means a folder next to this file.

The Red Hat state, `default/patching/dnf-automatic/init.sls`, installs the package, adds my config and turns on the timer:

```yaml
install_dnf_automatic:
  pkg.installed:
    - name: dnf-automatic

dnf-automatic-config:
  file.managed:
    - name: /etc/dnf/automatic.conf
    - source: salt://default/patching/dnf-automatic/automatic.conf
    - user: root
    - group: root
    - mode: '0644'

enable-dnf-timer:
  service.running:
    - name: dnf-automatic.timer
    - enable: true
```

These are the settings that matter in `automatic.conf`. It installs every update, and only reboots when one needs it, such as a new kernel:

```ini
[commands]
upgrade_type = default
apply_updates = yes
reboot = when-needed
```

Because a server can now reboot itself, anything important on it has to be enabled so it starts again on its own.

## Running a highstate on a schedule

A highstate applies everything the top file gives a server in one go. By hand, that is:

```sh
sudo salt '*' state.apply
```

I don't want to log in to the master to run that after every change, so each minion runs it once an hour. This is `schedule.conf`:

```yaml
schedule:
  highstate:
    function: state.highstate
    minutes: 60
    splay: 300
    run_on_start: True
```

`splay` spreads the servers out over five minutes, so they don't all run at once. `run_on_start` also runs it when the minion starts, so a server that has just rebooted doesn't wait an hour for its firewall rules.

This state, `default/minion/highstate/init.sls`, puts the schedule on each server:

```yaml
highstate:
  file.managed:
    - name: /etc/salt/minion.d/schedule.conf
    - source: salt://default/minion/highstate/schedule.conf
    - user: root
    - group: root
    - mode: '0644'

enable_minion:
  service.enabled:
    - name: salt-minion

restart_minion:
  cmd.run:
    - name: salt-call --local service.restart salt-minion
    - bg: True
    - onchanges:
      - file: highstate
```

- The file name has to end in `.conf`, or the minion ignores it.
- The minion only reads its config when it starts, so it needs a restart. `onchanges` means that only happens when the file has changed.
- `bg: True` runs the restart in the background. Otherwise, the minion would stop itself halfway through the job.
- `enable_minion` makes sure the minion starts on boot. I found some of mine were disabled, so the master couldn't reach them.

With GitFS and the schedule together, a change I push to `main` reaches every server within about an hour. It also means anything Salt manages that was changed by hand gets put back, so I do a full dry run before turning it on for a server:

```sh
sudo salt 'radarr*' state.apply test=True
```

To check a minion has picked up the schedule:

```sh
sudo salt 'radarr*' schedule.list
```
