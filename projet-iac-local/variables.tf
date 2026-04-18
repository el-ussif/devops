variable "cidr_block" {
  default = "10.0.0.0/16"
}

variable "instance_count" {
  default = 3
}

variable "instance_type" {
  default = "t2.micro"
}

variable "ami" {
  default = "ami-123456"
}
