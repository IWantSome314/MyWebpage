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
