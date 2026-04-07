import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateClientDto } from './dto/create-client.dto';

@Injectable()
export class ClientsService {
  constructor(private readonly prisma: PrismaService) {}

  list(organizationId: string) {
    return this.prisma.client.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getOne(organizationId: string, clientId: string) {
    const client = await this.prisma.client.findFirst({
      where: { id: clientId, organizationId },
    });
    if (!client) {
      throw new NotFoundException('Client not found');
    }
    return client;
  }

  create(organizationId: string, dto: CreateClientDto) {
    return this.prisma.client.create({
      data: {
        organizationId,
        name: dto.name,
        email: dto.email,
        phone: dto.phone,
      },
    });
  }
}
