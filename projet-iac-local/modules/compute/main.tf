resource "aws_instance" "web" {
  count = var.instance_count

  ami           = var.ami
  instance_type = var.instance_type

  vpc_security_group_ids = [var.sg_id]

  tags = {
    Name = "server-${count.index}"
  }
}