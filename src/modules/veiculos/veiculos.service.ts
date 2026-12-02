import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { PaginationDto } from "../../common/pagination.dto";
import { CreateVeiculoDto, UpdateVeiculoDto } from "./dto";

@Injectable()
export class VeiculosService {
  constructor(private prisma: PrismaService) {}
  private normalizeRenavam(renavam?: string | null): string | null | undefined {
    if (renavam === undefined) return undefined;
    if (renavam === null) return null;
    const trimmed = renavam.trim();
    return trimmed === "" ? null : trimmed;
  }

  async create(data: CreateVeiculoDto) {
    return this.prisma.veiculo.create({
      data: {
        ...data,
        renavam: this.normalizeRenavam(data.renavam),
      },
    });
  }
  async findAll({ page, limit }: PaginationDto) {
    return this.prisma.veiculo.findMany({
      skip: (page - 1) * limit,
      take: limit,
      where: { ativo: true },
      orderBy: { nome: "asc" },
    });
  }
  async findOne(id: number) {
    const item = await this.prisma.veiculo.findUnique({ where: { id } });
    if (!item) throw new NotFoundException("Veículo não encontrado");
    return item;
  }
  async update(id: number, data: UpdateVeiculoDto) {
    await this.findOne(id);
    return this.prisma.veiculo.update({
      where: { id },
      data: {
        ...data,
        ...(data.renavam !== undefined && {
          renavam: this.normalizeRenavam(data.renavam),
        }),
      },
    });
  }
  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.veiculo.update({
      where: { id },
      data: { ativo: false },
    });
  }
}
