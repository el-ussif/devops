module "network" {
  source     = "./modules/network"
  cidr_block = var.cidr_block
}

module "security" {
  source = "./modules/security"
  vpc_id = module.network.vpc_id
}

module "compute" {
  source         = "./modules/compute"
  instance_count = var.instance_count
  instance_type  = var.instance_type
  ami            = var.ami
  sg_id          = module.security.sg_id
}