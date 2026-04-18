# projet-iac-local

Infrastructure as Code (IaC) de **démonstration** avec **Terraform** et le provider **AWS**. Le projet est pensé pour tourner contre **[LocalStack](https://localstack.cloud/)** sur la machine locale : les appels API AWS (notamment **EC2**) sont redirigés vers un émulateur au lieu du compte AWS réel.

> **Important :** ce dépôt illustre une chaîne **VPC → groupe de sécurité → instances EC2** en modules Terraform. Les valeurs par défaut (`ami-123456`, clés `test`, etc.) sont adaptées au **lab local**, pas à la production.

---

## Sommaire

1. [Objectifs](#objectifs)
2. [Architecture](#architecture)
3. [Structure du dépôt](#structure-du-dépôt)
4. [Modules Terraform](#modules-terraform)
5. [Provider AWS et LocalStack](#provider-aws-et-localstack)
6. [Variables](#variables)
7. [Fichiers de valeurs (`terraform.tfvars`)](#fichiers-de-valeurs-terraformtfvars)
8. [Sorties (outputs)](#sorties-outputs)
9. [Prérequis](#prérequis)
10. [Démarrer LocalStack](#démarrer-localstack)
11. [Utiliser Terraform](#utiliser-terraform)
12. [AWS CLI contre LocalStack](#aws-cli-contre-localstack)
13. [Interface web et diagnostic](#interface-web-et-diagnostic)
14. [Passer sur un vrai compte AWS](#passer-sur-un-vrai-compte-aws)
15. [Limitations et bonnes pratiques](#limitations-et-bonnes-pratiques)

---

## Objectifs

- Apprendre ou tester **Terraform** avec une structure **modulaire** (`network`, `security`, `compute`).
- Déployer une stack minimaliste **sans frais AWS** grâce à **LocalStack** (émulation locale des API EC2).
- Disposer d’une base documentée pour étendre le projet (sous-réseaux, IGW, clés SSH, AMI réelles, autres services).

---

## Architecture

Flux logique des ressources :

```mermaid
flowchart LR
  subgraph network["Module network"]
    VPC["aws_vpc.main"]
  end
  subgraph security["Module security"]
    SG["aws_security_group.web"]
  end
  subgraph compute["Module compute"]
    EC2["aws_instance.web\ncount = N"]
  end
  VPC -->|"vpc_id"| SG
  SG -->|"sg_id"| EC2
```

- Un **VPC** reçoit un **CIDR** configurable.
- Un **security group** attaché au VPC autorise le **SSH (TCP/22)** depuis n’importe quelle origine (`0.0.0.0/0`) — pratique en lab, **à restreindre en production**.
- **Plusieurs instances EC2** (`count`) partagent ce security group.

> En environnement AWS réel, des **sous-réseaux**, une **Internet Gateway**, une **table de routage** et souvent un **`subnet_id`** sur l’instance sont nécessaires. Le module compute actuel ne fixe **pas** de sous-réseau : LocalStack accepte souvent une configuration simplifiée ; un déploiement réel exigerait d’enrichir les modules.

---

## Structure du dépôt

| Chemin | Rôle |
|--------|------|
| `main.tf` | Déclare les modules et enchaîne les dépendances (`vpc_id` → `security` → `compute`). |
| `variables.tf` | Variables **racine** avec valeurs par défaut. |
| `terraform.tfvars` | Surcharge optionnelle des variables (ex. `instance_count`). |
| `provider.tf` | Configuration du provider `aws` (région, credentials factices, **endpoint LocalStack**). |
| `outputs.tf` | Expose les IDs des instances créées. |
| `docker-compose.localstack.yml` | Démarre LocalStack avec le service **EC2** activé. |
| `environments/local/terraform.tfvars` | Emplacement possible pour des tfvars par environnement (fichier peut être vide ou complété). |
| `modules/network/` | VPC. |
| `modules/security/` | Groupe de sécurité SSH. |
| `modules/compute/` | Instances EC2 en nombre variable. |
| `.gitignore` | Exclut `.terraform/`, l’état Terraform (souvent pour ne pas versionner de secrets ni un état bruyant — **adapter** selon votre politique). |

---

## Modules Terraform

### Module `network` (`./modules/network`)

| Fichier | Contenu |
|---------|---------|
| `main.tf` | `aws_vpc` avec `cidr_block = var.cidr_block`. |
| `variables.tf` | Variable d’entrée **`cidr_block`** (sans défaut dans le module : la valeur vient de la racine). |
| `outputs.tf` | **`vpc_id`** : identifiant du VPC, consommé par le module `security`. |

### Module `security` (`./modules/security`)

| Fichier | Contenu |
|---------|---------|
| `main.tf` | `aws_security_group` nommé **`web-sg`**, rattaché au VPC. Règle **ingress** : port **22** TCP depuis **`0.0.0.0/0`**. |
| `variables.tf` | **`vpc_id`** (fourni par `module.network`). |
| `outputs.tf` | **`sg_id`** passé au module `compute`. |

### Module `compute` (`./modules/compute`)

| Fichier | Contenu |
|---------|---------|
| `main.tf` | `aws_instance.web` avec **`count`**, tags `Name = server-0`, `server-1`, … |
| `variables.tf` | `instance_count`, `instance_type`, `ami`, `sg_id`. |
| `outputs.tf` | Liste **`instance_ids`** pour toutes les instances. |

Les variables de ce module sont alimentées par la racine : voir `main.tf` racine.

---

## Provider AWS et LocalStack

Le fichier **`provider.tf`** configure :

| Paramètre | Rôle |
|-----------|------|
| `region` | **`us-east-1`** — doit rester **cohérent** avec vos appels CLI et la configuration LocalStack testée. |
| `access_key` / `secret_key` | Valeurs **`test`** : acceptées par LocalStack ; **ne pas utiliser en production**. |
| `skip_credentials_validation` / `skip_metadata_api_check` / `skip_requesting_account_id` | Évitent des validations inutiles contre le vrai AWS lorsqu’on cible LocalStack. |
| `endpoints { ec2 = "http://localhost:4566" }` | Envoie **toutes les requêtes API EC2** (VPC, SG, instances) vers le **port 4566** où écoute LocalStack. |

Sans LocalStack en marche sur `localhost:4566`, `terraform apply` échouera.

---

## Variables

Déclarées dans **`variables.tf`** à la racine :

| Variable | Défaut | Description |
|----------|--------|-------------|
| `cidr_block` | `10.0.0.0/16` | Plage du VPC. |
| `instance_count` | `3` | Nombre d’instances EC2. |
| `instance_type` | `t2.micro` | Type d’instance. |
| `ami` | `ami-123456` | ID d’AMI **factice** pour LocalStack ; sur AWS réel il faudrait une AMI existante dans la région. |

---

## Fichiers de valeurs (`terraform.tfvars`)

- **`terraform.tfvars`** à la racine : appliqué automatiquement par Terraform. Exemple actuel :  

  `instance_count = 3`

- **`environments/local/terraform.tfvars`** : utile pour une organisation par environnement ; pour l’utiliser il faut lancer Terraform avec **`-var-file=environments/local/terraform.tfvars`** (ou fusionner/copier les valeurs dans le tfvars principal).

Les variables non définies dans `terraform.tfvars` prennent les **defaults** de `variables.tf`.

---

## Sorties (outputs)

Dans **`outputs.tf`** :

- **`instances`** : liste des **identifiants d’instances** renvoyés par `module.compute.instance_ids` (équivalent aux IDs renvoyés pour `aws_instance.web[*].id`).

Commande utile après apply :

```bash
terraform output
```

---

## Prérequis

- **Docker** (ou compatible) pour LocalStack.
- **Terraform** installé ([documentation officielle](https://developer.hashicorp.com/terraform/install)).
- Optionnel : **AWS CLI v2** pour interroger LocalStack en ligne de commande.

Initialisation du projet (téléchargement du provider AWS) :

```bash
cd projet-iac-local
terraform init
```

---

## Démarrer LocalStack

LocalStack doit exposer les API **EC2** ; sans cela Terraform renvoie une erreur du type **« Service 'ec2' is not enabled »**.

Avec le fichier fourni :

```bash
docker compose -f docker-compose.localstack.yml up -d
```

Points importants :

- **`SERVICES=ec2`** dans le compose : indispensable pour ce projet.
- Certaines images récentes peuvent exiger un **`LOCALSTACK_AUTH_TOKEN`** (compte LocalStack) ; le compose épingle une image **`3.8.1`** pour limiter ce cas — à ajuster selon vos contraintes.

Vérifier que le conteneur tourne et que le port **4566** répond (ex. santé : voir [section diagnostic](#interface-web-et-diagnostic)).

---

## Utiliser Terraform

Depuis le répertoire **`projet-iac-local/`** :

```bash
terraform fmt -recursive
terraform validate
terraform plan
terraform apply
terraform destroy
```

- **`plan`** : montre VPC, security group, instances (selon `instance_count`).
- **`apply`** : crée l’état dans `terraform.tfstate` (fichier **local** ; pensez au partage d’équipe et aux **backends** distants pour un usage sérieux).

---

## AWS CLI contre LocalStack

L’interface en ligne de commande **`aws`** ne lit **pas** `provider.tf`. Il faut :

1. Indiquer l’**endpoint** LocalStack : `--endpoint-url=http://localhost:4566`
2. Définir une **région** : ex. `--region us-east-1` ou `export AWS_DEFAULT_REGION=us-east-1`
3. Utiliser des identifiants factices acceptés par LocalStack :

```bash
export AWS_ACCESS_KEY_ID=test
export AWS_SECRET_ACCESS_KEY=test
export AWS_DEFAULT_REGION=us-east-1
```

Exemple :

```bash
aws --endpoint-url=http://localhost:4566 --region us-east-1 ec2 describe-instances
```

---

## Interface web et diagnostic

- **Pas de console AWS complète** en local sur un seul port comme en cloud.
- **`http://localhost:4566/_localstack/health`** (ou chemins équivalents selon la version) : souvent du **JSON** dans le navigateur pour vérifier l’état des services.
- **Application LocalStack** (ressources, instance management) : voir [app.localstack.cloud](https://app.localstack.cloud) — interface **hébergée** qui peut se connecter à votre instance locale (compte / jeton selon l’offre).

---

## Passer sur un vrai compte AWS

Pour cibler **AWS réel** plutôt que LocalStack :

1. Retirer ou commenter le bloc **`endpoints`** dans `provider.tf` (ou utiliser des **workspaces** / **fichiers provider** séparés).
2. Utiliser des **credentials** valides (variables d’environnement `AWS_*`, profil `~/.aws/credentials`, OIDC CI, etc.) et **supprimer** les `skip_*` si vous voulez un comportement standard.
3. Remplacer **`ami-123456`** par une **AMI valide** dans la région choisie (data source `aws_ami`, AMI partagée, etc.).
4. Enrichir le réseau : **subnets**, **route tables**, **Internet Gateway**, association SG/subnets, **key pair**, etc., selon les règles de votre organisation.

---

## Limitations et bonnes pratiques

| Sujet | Détail |
|--------|--------|
| **Sécurité** | Le security group autorise le SSH depuis **le monde entier** : acceptable en **lab uniquement**. |
| **AMI** | La valeur par défaut est un **placeholder** ; sur AWS réel, sans AMI correcte, le déploiement échouerait ou serait incohérent. |
| **État Terraform** | `.gitignore` exclut `*.tfstate` : pratique courante pour éviter commits accidentels ; en équipe, privilégier un **backend distant** (S3 + DynamoDB, Terraform Cloud, etc.). |
| **LocalStack** | L’émulation EC2 n’est pas 100 % identique à AWS ; certains comportements ou attributs peuvent différer. |
| **Secrets** | Ne jamais committer de clés réelles ; pour les vrais comptes, privilégier **IAM roles**, coffres, **Vault**, etc. |

---

## Références

- [Terraform AWS Provider](https://registry.terraform.io/providers/hashicorp/aws/latest/docs)
- [LocalStack documentation](https://docs.localstack.cloud/)
- [AWS CLI avec endpoint personnalisé](https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-envvars.html)

---

*Documentation alignée sur l’état du dépôt à la rédaction ; en cas d’écart dans les fichiers `.tf`, la version dans Git fait foi.*
