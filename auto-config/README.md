# auto-config — Lab Vagrant multi-VM + Ansible

Ce dossier regroupe une **grappe de machines virtuelles Ubuntu** (Vagrant / VirtualBox) et un **playbook Ansible** pour installer Docker, durcir l’accès (UFW), créer un utilisateur de déploiement et copier une stack applicative lancée avec **Docker Compose v2**.

## Sommaire

- [Contenu du dépôt](#contenu-du-dépôt)
- [Machines virtuelles](#machines-virtuelles)
- [Ansible : inventaire, playbook et rôles](#ansible--inventaire-playbook-et-rôles)
- [Variables utiles](#variables-utiles)
- [Prérequis](#prérequis)
- [Démarrage rapide](#démarrage-rapide)
- [Commandes Vagrant](#commandes-vagrant)
- [Dépannage](#dépannage)
- [Références](#références)

## Contenu du dépôt

| Élément | Rôle |
|--------|------|
| `Vagrantfile` | **5** VM Ubuntu 22.04 (`ubuntu/jammy64`), hostname + IP fixe sur réseau privé. |
| `ansible.cfg` | Inventaire par défaut, `host_key_checking = False` (**lab uniquement**). |
| `inventory/hosts.ini` | Groupes `servers`, `databases`, `loadbalancers` + clés SSH Vagrant par VM. |
| `group_vars/all.yml` | Variables globales (`user_devops`, `app_path`). |
| `site.yml` | Play sur le groupe `servers` avec `become: true` et les rôles `docker`, `security`, `app`. |
| `roles/docker` | Paquets Ubuntu `docker.io`, plugin **Compose v2** (binaire GitHub). |
| `roles/security` | UFW (SSH, HTTP, HTTPS), activation du pare-feu, utilisateur `devops` (sudo). |
| `roles/app` | Répertoire applicatif, copie du projet depuis la machine de contrôle, `docker compose up`. |

## Machines virtuelles

| Nom Vagrant | Hostname | IP (réseau privé) | Groupe Ansible (exemple) |
|-------------|----------|-------------------|---------------------------|
| `serveur1` | `serveur1` | `192.168.56.20` | `servers` |
| `serveur2` | `serveur2` | `192.168.56.21` | `servers` |
| `serveur3` | `serveur3` | `192.168.56.22` | `databases` |
| `serveur4` | `serveur4` | `192.168.56.23` | `loadbalancers` |
| `serveur5` | `serveur5` | `192.168.56.24` | `loadbalancers` |

Le réseau est un **`private_network`** VirtualBox (souvent `192.168.56.0/24` selon la config hôte).

## Ansible : inventaire, playbook et rôles

- **`site.yml`** s’applique au groupe **`servers`** uniquement (`192.168.56.20` et `192.168.56.21`). Les autres groupes sont prêts pour d’autres playbooks ou un `hosts: all` ultérieur.
- Chaque hôte référence la **clé privée Vagrant** de la VM correspondante (`.vagrant/machines/<nom>/virtualbox/private_key`), avec `ansible_user=vagrant`.
- **Collection requise** pour le rôle `app` : `community.docker` (module `docker_compose_v2`). Installation :  
  `ansible-galaxy collection install community.docker`

### Rôle `docker`

- Installation de `docker.io` via APT.
- Téléchargement du **plugin Docker Compose v2** depuis les [releases GitHub docker/compose](https://github.com/docker/compose/releases) vers `/usr/local/lib/docker/cli-plugins/docker-compose` (la version est épinglée dans `roles/docker/defaults/main.yml`).
- Les VM doivent pouvoir résoudre les noms et joindre **Internet en HTTPS** pour ce téléchargement (sinon erreur DNS / `urlopen`).

### Rôle `security`

- Installation d’**UFW**, ouverture des ports **22**, **80**, **443**, activation du pare-feu.
- Création de l’utilisateur défini par `user_devops` (par défaut `devops`) avec groupe **sudo**.

### Rôle `app`

- Création de `app_path` (par défaut `/home/devops/apps`).
- Copie récursive du répertoire **`app_src`** depuis la **machine de contrôle** (par défaut `{{ playbook_dir }}/../local-stack-projects`, configurable — doit contenir un `docker-compose.yml` ou `compose.yaml`).
- Démarrage de la stack avec **`community.docker.docker_compose_v2`** (`state: present`).

## Variables utiles

| Emplacement | Variables | Description |
|-------------|-----------|-------------|
| `group_vars/all.yml` | `user_devops`, `app_path` | Utilisateur Linux créé par le rôle security ; répertoire de déploiement sur les VM. |
| `roles/app/defaults/main.yml` | `app_src` | Chemin **sur le contrôleur Ansible** vers le dossier à copier (souvent un dossier frère de `auto-config/`). |
| `roles/docker/defaults/main.yml` | `docker_compose_v2_version` | Version du binaire Compose v2 téléchargé depuis GitHub. |

Pour déployer un autre projet (par ex. `b2b-invoice` à la racine du dépôt parent), surcharge par exemple dans `group_vars/all.yml` :

```yaml
app_src: "{{ playbook_dir }}/../b2b-invoice"
```

## Prérequis

- [Vagrant](https://developer.hashicorp.com/vagrant/downloads)
- [VirtualBox](https://www.virtualbox.org/) (ou autre backend compatible avec ta config Vagrant)
- Box **`ubuntu/jammy64`** (téléchargée au premier `vagrant up`)
- [Ansible](https://docs.ansible.com/ansible/latest/installation_guide/intro_installation.html) sur la machine de contrôle
- Collection **`community.docker`** : `ansible-galaxy collection install community.docker`
- Un répertoire projet avec **Docker Compose** accessible depuis `app_src` (voir ci-dessus)

## Démarrage rapide

Depuis ce dossier (`auto-config/`) :

```bash
# 1. Démarrer les VM (sinon SSH / Ansible en timeout)
vagrant up

# 2. Vérifier la connectivité Ansible (tous les groupes)
ansible 'servers:databases:loadbalancers' -m ping

# 3. Appliquer le playbook (rôles docker, security, app sur le groupe servers)
ansible-playbook site.yml
```

Avec `ansible.cfg` présent, l’inventaire par défaut est `inventory/hosts.ini` ; tu peux omettre `-i inventory/hosts.ini` si tu lances les commandes depuis `auto-config/`.

## Commandes Vagrant

```bash
vagrant up                 # Toutes les VM
vagrant up serveur1        # Une seule
vagrant ssh serveur1       # SSH
vagrant halt               # Arrêt propre
vagrant destroy            # Supprime les VM (disques)
vagrant ssh-config         # Ports, IdentityFile, etc.
```

## Dépannage

| Symptôme | Piste |
|----------|--------|
| `ssh: connect … Operation timed out` | Les VM ne tournent pas : `vagrant up`. |
| `Host key verification failed` | Clés obsolètes dans `~/.ssh/known_hosts` : `ssh-keygen -R 192.168.56.XX` ou, en lab uniquement, `host_key_checking = False` (déjà dans `ansible.cfg`). |
| `Permission denied (publickey)` | Vérifier que `inventory/hosts.ini` pointe vers la bonne clé `.vagrant/machines/<nom>/virtualbox/private_key` pour chaque IP. |
| `Temporary failure in name resolution` sur le téléchargement Compose | Les VM n’ont pas de DNS / pas d’accès Internet : vérifier la config réseau VirtualBox et la résolution DNS sur l’invité. |
| `Could not find or access` pour la copie d’app | Le chemin `app_src` sur le contrôleur n’existe pas ou ne contient pas la stack attendue ; ajuster `app_src` ou créer le dossier. |
| Module `docker_compose` supprimé | Le playbook utilise **`docker_compose_v2`** (Compose plugin v2), pas l’ancien module Compose v1. |

**Sécurité :** ne pas réutiliser `host_key_checking = False` tel quel en production ; gérer les clés d’hôte et les secrets (Ansible Vault, etc.) selon ton environnement.

## Références

- [Documentation Vagrant](https://developer.hashicorp.com/vagrant/docs)
- [Box Ubuntu jammy64](https://app.vagrantup.com/ubuntu/boxes/jammy64)
- [Ansible](https://docs.ansible.com/)
- [collection community.docker — docker_compose_v2](https://docs.ansible.com/ansible/latest/collections/community/docker/docker_compose_v2_module.html)
- [Docker Compose releases](https://github.com/docker/compose/releases)
