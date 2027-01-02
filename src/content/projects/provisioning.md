---
title: Provisioning
description: Using Terraform to build the virtual machines in my homelab from code, instead of clicking through Proxmox
date: 2027-01-02
category: homelab
images: ["/provisioning.svg"]
tech: ["Terraform", "Proxmox", "cloud-init", "GitLab"]
---

I want to be able to build a new server in my homelab from code. Terraform describes what the virtual machine (VM) should look like, and Proxmox builds it. I'm new to Terraform, so I'm writing the code myself and learning as I go.

This is a work in progress. The cloud images are done, and I'm working on the first VM.

## Goals

- Keeping my VM builds in Git
- Downloading the Ubuntu and Rocky cloud images with Terraform
- Building my first VM from one of those images
- Describing all my VMs in one list, so a new server is only a few extra lines
- Using Salt to set up what runs inside each VM
- Running it all from a web page with [Windmill](https://www.windmill.dev/), with a form for choosing the options

## How it fits together

Each tool has one job:

- **Terraform** builds the VM: its CPU, memory, disk and network
- **cloud-init** sets up the first login and IP address when the VM starts
- **Salt** installs and manages the software. There's more about that on my [Salt page](/salt).
- **Windmill** will be the front end, so I can fill in a form instead of editing files

The code is in one Git repo, with a folder for each part:

```
linux-deployments/
├── templates/    # downloads the cloud images
└── vms/          # builds the VMs
```

Each folder has its own Terraform state, which is Terraform's record of what it has built. Removing a VM can't take the images with it.

## Giving Terraform access

Terraform has its own Proxmox user and API token, so it doesn't use my login. The user has no password and a role with only the permissions it needs.

I use the [bpg/proxmox](https://registry.terraform.io/providers/bpg/proxmox/latest/docs) provider, which is the plugin that lets Terraform talk to Proxmox:

```hcl
terraform {
  required_providers {
    proxmox = {
      source  = "bpg/proxmox"
      version = "~> 0.127.0"
    }
  }
}

provider "proxmox" {
  endpoint  = "https://pve.example.com:8006/"
  api_token = var.proxmox_api_token
}
```

The token is kept in `terraform.tfvars`, which Git ignores along with the state files:

```
*.tfvars
.terraform/
*.tfstate
*.tfstate.backup
```

## Downloading the cloud images

A cloud image is a ready-made disk with the operating system already installed, so there's no installer to click through. This downloads Ubuntu 26.04 straight to Proxmox:

```hcl
resource "proxmox_download_file" "ubuntu_image" {
  content_type = "import"
  datastore_id = "local"
  node_name    = "pve"
  url          = "https://cloud-images.ubuntu.com/resolute/current/resolute-server-cloudimg-amd64.img"
  file_name    = "ubuntu-image.qcow2"
}
```

Ubuntu's file ends in `.img`, but it's really a qcow2 disk, so `file_name` gives it the ending Proxmox expects. Rocky 10 works the same way, and its file already has the right ending.

Proxmox storage doesn't accept this type of file by default. **Import** has to be turned on for it under **Datacenter > Storage**.

To run it:

```sh
terraform init
terraform validate
terraform plan
terraform apply
```

`plan` shows what will change before anything happens, so it's worth reading before typing yes to `apply`.

## What I've learned so far

- **Permissions:** my first download failed with a 403 error, because I hadn't given the Terraform user a role. The download needs `Datastore.AllocateTemplate`, `Sys.Audit` and `Sys.Modify`.
- **State matters:** I started with the images and VMs in one folder. Moving the code alone would have made Terraform try to delete the image, so I destroyed it, moved the code and downloaded it again.
- **Values and blocks:** `name = "web"` sets one value, but `cpu { }` is a block that holds a group of settings.

## What's next

- Finish the first VM and log in to it
- Install Windmill on it
- Move from one VM to a list of them
- Add a form in Windmill that starts a build
