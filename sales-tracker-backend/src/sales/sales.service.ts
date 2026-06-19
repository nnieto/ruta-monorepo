import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PaymentStatus } from '../common/enums/payment-status.enum';
import { Sale } from '../entities/sale.entity';
import { CreateSaleDto } from './dto/create-sale.dto';
import { UpdateSaleDto } from './dto/update-sale.dto';

@Injectable()
export class SalesService {
  constructor(
    @InjectRepository(Sale)
    private readonly salesRepository: Repository<Sale>,
  ) {}

  create(dto: CreateSaleDto): Promise<Sale> {
    const sale = this.salesRepository.create(dto);
    return this.salesRepository.save(sale);
  }

  findAll(): Promise<Sale[]> {
    return this.salesRepository.find({
      relations: { customer: true, seller: true },
      order: { createdAt: 'DESC' },
    });
  }

  findPending(): Promise<Sale[]> {
    return this.salesRepository.find({
      where: { status: PaymentStatus.PENDING },
      relations: { customer: true, seller: true },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<Sale> {
    const sale = await this.salesRepository.findOne({
      where: { id },
      relations: { customer: true, seller: true },
    });
    if (!sale) {
      throw new NotFoundException(`Sale with id "${id}" not found`);
    }
    return sale;
  }

  async update(id: string, dto: UpdateSaleDto): Promise<Sale> {
    const sale = await this.findOne(id);
    Object.assign(sale, dto);
    return this.salesRepository.save(sale);
  }

  async remove(id: string): Promise<void> {
    const sale = await this.findOne(id);
    await this.salesRepository.remove(sale);
  }
}
