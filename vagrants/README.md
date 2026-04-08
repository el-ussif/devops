# Vagrants

This folder contains Vagrant environments for exercises and experiments around virtualization and networking.

## Goals

- Spin up reproducible virtual machines quickly.
- Try multi-VM setups (private network, distributed scenarios, etc.).
- Keep a set of examples to reuse or extend later.

## Prerequisites

- **Vagrant** — [Install Vagrant](https://developer.hashicorp.com/vagrant/downloads); use a recent 2.x release.
- **Provider** — Typically **VirtualBox** ([downloads](https://www.virtualbox.org/wiki/Downloads)); other providers (e.g. VMware, libvirt) work if you configure them in Vagrant.
- **Box** — The examples use `ubuntu/jammy64` (Ubuntu 22.04 LTS), which Vagrant downloads on first `vagrant up`.

## Projects

### `auto-config/`

Five Ubuntu VMs (`serveur1`–`serveur5`) on a private network (`192.168.56.20`–`.24`). See [auto-config/README.md](auto-config/README.md).

### `vagrant-3vm/`

Three Ubuntu VMs on a **host-only / private network** (VirtualBox “vboxnet” style, often `192.168.56.0/24`):

| VM | Hostname | Private IP | Notes |
|----|----------|--------------|--------|
| `vm1` | `vm1` | `192.168.56.11` | Same base box for all three; roles are up to you. |
| `vm2` | `vm2` | `192.168.56.12` | Ping or SSH between VMs on this subnet. |
| `vm3` | `vm3` | `192.168.56.13` | No extra forwarded ports in the `Vagrantfile` beyond SSH. |

**Ports:** The `Vagrantfile` does not define `forwarded_port` entries. **SSH** uses Vagrant’s default NAT forwarding (host port varies per VM, shown by `vagrant ssh-config`). Services you install inside a VM are reachable on the private IPs from the host or other VMs if you open firewall rules and bind listeners correctly.

## Useful commands

Run these from the project directory (e.g. `vagrant-3vm/`):

```bash
# Create and start all VMs
vagrant up

# SSH into a named machine
vagrant ssh vm1

# Halt all VMs (keep disks)
vagrant halt

# Destroy all VMs (removes disks — data loss)
vagrant destroy

# Reload config after editing Vagrantfile
vagrant reload

# Show SSH connection details (ports, keys)
vagrant ssh-config
```

Per-VM examples:

```bash
vagrant up vm2
vagrant ssh vm2 -- -t 'ip addr && ping -c 2 192.168.56.11'
```
