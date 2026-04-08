# auto-config — environnement Vagrant multi-VM

Ce dossier contient une configuration Vagrant pour démarrer **plusieurs machines virtuelles Ubuntu** sur un **réseau privé** hôte, utile pour des tests réseau, de la configuration distribuée ou des exercices de virtualisation.

> Ce document sera enrichi plus tard (scripts de provisioning, rôles par machine, etc.). Pour l’instant il décrit uniquement ce qui est présent dans le dépôt.

## Contenu actuel

| Fichier | Description |
|---------|-------------|
| `Vagrantfile` | Définition de **5** VM Ubuntu 22.04 (`ubuntu/jammy64`), chacune avec un hostname et une IP privée fixe. |

## Machines virtuelles

| Nom | Hostname | IP (réseau privé) |
|-----|----------|-------------------|
| `serveur1` | `serveur1` | `192.168.56.20` |
| `serveur2` | `serveur2` | `192.168.56.21` |
| `serveur3` | `serveur3` | `192.168.56.22` |
| `serveur4` | `serveur4` | `192.168.56.23` |
| `serveur5` | `serveur5` | `192.168.56.24` |

Le réseau utilisé est **`private_network`** (typiquement VirtualBox Host-Only, souvent `192.168.56.0/24` selon la configuration de l’hôte).

## Prérequis

- [Vagrant](https://developer.hashicorp.com/vagrant/downloads)
- Un fournisseur de virtualisation, en pratique **VirtualBox** (ou autre, si configuré correctement)
- La box `ubuntu/jammy64` (téléchargée au premier `vagrant up`)

## Commandes utiles

Depuis ce dossier (`vagrants/auto-config/`) :

```bash
# Démarrer toutes les VM
vagrant up

# Démarrer une seule machine
vagrant up serveur1

# Connexion SSH
vagrant ssh serveur1

# Arrêter toutes les VM
vagrant halt

# Détruire les VM (disques supprimés)
vagrant destroy

# Voir la configuration SSH (ports, identités)
vagrant ssh-config
```

## À faire / idées (plus tard)

- Provisioning (shell, Ansible, Docker) pour installer des services.
- Documentation des scénarios d’usage (cluster, DNS, pare-feu, etc.).
- Ports ou dossiers synchronisés si besoin.

---

## Référence rapide

- [Documentation Vagrant](https://developer.hashicorp.com/vagrant/docs)
- [Box Ubuntu](https://app.vagrantup.com/ubuntu/boxes/jammy64)
