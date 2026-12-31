---
title: Ansible
description: Learning to use Ansible in my homelab environment
date: 2026-05-26
category: ansible
images: ["/ansible.png", "/ansible-02.png"]
tech: ["Ansible", "Scripting", "Management"]
---

Ansible is a management tool used in homelabs and larger infrastructure to maintain a consistent environment.

## Goals

- Understand the basics of Ansible (Inventory, Playbook, Task, Module)
- Create an inventory for my hosts
- Create a playbook
- Variables and templates
- Provision and build Proxmox VMs

## Setting up

I started off by installing Ansible on my desktop, which I can later move to a server.

```bash
╭─hamish@hamish in ~
╰─λ sudo pacman -S ansible
[sudo] password for hamish:
resolving dependencies...
looking for conflicting packages...

Package (14)               New Version  Net Change  Download Size

extra/ansible-core         2.21.0-1      24.01 MiB       3.60 MiB
extra/python-bcrypt        5.0.0-2        0.49 MiB       0.20 MiB
extra/python-cffi          2.0.0-2        1.38 MiB       0.28 MiB
extra/python-cryptography  48.0.0-1       6.58 MiB       1.47 MiB
extra/python-fluidity      0.2.1-8        0.05 MiB       0.01 MiB
extra/python-invoke        3.0.3-1        1.05 MiB       0.19 MiB
extra/python-jinja         1:3.1.6-3      2.04 MiB       0.32 MiB
extra/python-lexicon       3.0.0-2        0.03 MiB       0.01 MiB
extra/python-markupsafe    3.0.3-1        0.09 MiB       0.02 MiB
extra/python-paramiko      4.0.0-2        2.37 MiB       0.36 MiB
extra/python-pycparser     3.00-1         0.71 MiB       0.11 MiB
extra/python-pynacl        1.6.2-1        1.01 MiB       0.12 MiB
extra/python-resolvelib    1.2.1-2        0.19 MiB       0.04 MiB
extra/ansible              13.7.0-1     559.39 MiB      41.48 MiB

Total Download Size:    48.23 MiB
Total Installed Size:  599.40 MiB

:: Proceed with installation? [Y/n] y
```

I also created a GitHub repo to keep my playbooks in.

```
https://github.com/IWantSome314/ansible-playbook
```

This will store my playbooks, so I can move them to a VM once I think it's worth doing.

I have created an `inventory.yml` to list the hosts I will run my Ansible playbooks on.

I have also created a vault to keep secrets in, using `ansible-vault create group_vars/all/vault.yml`, as well as a gitignore, because I don't want my vault file in my Git repo even though it's encrypted.

```
╭─hamish@hamish in repo: ansible-playbook on  main [?] took 0s
╰─λ ls
drwxr-xr-x   - hamish 24 May 21:57  .git
drwxr-xr-x   - hamish 24 May 22:40  group_vars
.rw-r--r--  54 hamish 24 May 22:13 󱁻 ansible.cfg
.rw-r--r--  25 hamish 24 May 22:39 󰡯 gitginore
.rw-r--r-- 239 hamish 24 May 22:36  inventory.yml
.rw-r--r--  56 hamish 24 May 21:32  readme.md

╭─hamish@hamish in repo: ansible-playbook on  main [?] took 0s
╰─λ ls group_vars/all/
.rw------- 808 hamish 24 May 22:41  vault.yml

╭─hamish@hamish in repo: ansible-playbook on  main [?] took 0s
╰─λ
```

## Inventory

I started to create an inventory with a few of my existing VMs and tested it with a ping.

```yaml
all:
  children:
    management:
      hosts:
        slt-01:
        k3s-man-01:
    k3s:
      hosts:
        k3s-man-01:
        k3s-wrk-01:
        k3s-wrk-02:
```

```json
╰─λ ansible all -m ping -i inventory.yml
Vault password:
[WARNING]: Host 'k3s-wrk-02' is using the discovered Python interpreter at '/usr/bin/python3.12', but future installation of another Python interpreter could cause a different interpreter to be discovered. See https://docs.ansible.com/ansible-core/2.21/reference_appendices/interpreter_discovery.html for more information.
k3s-wrk-02 | SUCCESS => {
"ansible_facts": {
"discovered_interpreter_python": "/usr/bin/python3.12"
},
"changed": false,
"ping": "pong"
}
[WARNING]: Host 'k3s-wrk-01' is using the discovered Python interpreter at '/usr/bin/python3.12', but future installation of another Python interpreter could cause a different interpreter to be discovered. See https://docs.ansible.com/ansible-core/2.21/reference_appendices/interpreter_discovery.html for more information.
k3s-wrk-01 | SUCCESS => {
"ansible_facts": {
"discovered_interpreter_python": "/usr/bin/python3.12"
},
"changed": false,
"ping": "pong"
}
[WARNING]: Host 'k3s-man-01' is using the discovered Python interpreter at '/usr/bin/python3.12', but future installation of another Python interpreter could cause a different interpreter to be discovered. See https://docs.ansible.com/ansible-core/2.21/reference_appendices/interpreter_discovery.html for more information.
k3s-man-01 | SUCCESS => {
"ansible_facts": {
"discovered_interpreter_python": "/usr/bin/python3.12"
},
"changed": false,
"ping": "pong"
}
[WARNING]: Host 'slt-01' is using the discovered Python interpreter at '/usr/bin/python3.12', but future installation of another Python interpreter could cause a different interpreter to be discovered. See https://docs.ansible.com/ansible-core/2.21/reference_appendices/interpreter_discovery.html for more information.
slt-01 | SUCCESS => {
"ansible_facts": {
"discovered_interpreter_python": "/usr/bin/python3.12"
},
"changed": false,
"ping": "pong"
}
```

I then wanted to set some vars for a base user and port, so I created a vault to store my secrets in.

```bash
ansible-vault create group_vars/all/vault.yml
```

I then used those secrets/vars in my inventory:

```yaml
all:
  vars:
    ansible_user: "{{ vault_ansible_user }}"
    ansible_port: "{{ vault_ansible_port }}"
  children:
    management:
      hosts:
        slt-01:
        k3s-man-01:
    k3s:
      hosts:
        k3s-man-01:
        k3s-wrk-01:
        k3s-wrk-02:
```

I have now gone through and added most of my servers, the ones that I want managed. Maybe I'll add the rest later, depending on how far I take Ansible.

## My first playbook

Since Ansible is agentless, I need to set up my SSH key on my servers for my Ansible user. I am creating a playbook to do this. It won't work until I've done it manually first, but later I can change the playbook to swap my desktop's SSH key for a new one on each of the servers, once I make a VM to use as my Ansible host.

I made a folder **`/playbooks`** which, if it isn't obvious, is where I will store my playbooks. Maybe I will organise it later if needed, but for now I've created a file called **ssh_key.yml**.

```yml
---
- name: Push ssh keys to hosts
  hosts: all # Specifying the hosts, in this case everything
  become: true # Become true runs the script/process/task or whatever as a privileged user (root)

  tasks:
    - name: create .ssh dir if needed
      file: # Ansible builtin module to specify we are working with a file or, as specified below, a directory. It checks if it exists: if so, there's nothing to do; if not, it creates it
        path: /home/{{ vault_ansible_user }}/.ssh # Specify the directory we are checking
        state: directory # Specifies the expected state of the target
        mode: '0700'
        owner: "{{ vault_ansible_user }}"
        group: "{{ vault_ansible_user }}"

    - name: Push ssh keys
      authorized_key: # Ansible ssh key module
        user: "{{ vault_ansible_user }}"
        state: present # Stating we want the key to be present for the mentioned user
        key: "{{ lookup('file', '~/.ssh/id_ed25519.pub') }}" # Setting the source/location of the key
```
