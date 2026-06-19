import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PaymentStatus } from '../common/enums/payment-status.enum';
import { PurchaseOrder } from '../entities/purchase-order.entity';
import { CreatePurchaseOrderDto } from './dto/create-purchase-order.dto';
import { UpdatePurchaseOrderDto } from './dto/update-purchase-order.dto';

@Injectable()
export class PurchaseOrdersService {
  constructor(
    @InjectRepository(PurchaseOrder)
    private readonly purchaseOrdersRepository: Repository<PurchaseOrder>,
  ) {}

  create(dto: CreatePurchaseOrderDto): Promise<PurchaseOrder> {
    const order = this.purchaseOrdersRepository.create(dto);
    return this.purchaseOrdersRepository.save(order);
  }

  findAll(): Promise<PurchaseOrder[]> {
    return this.purchaseOrdersRepository.find({
      relations: { provider: true },
      order: { createdAt: 'DESC' },
    });
  }

  findPending(): Promise<PurchaseOrder[]> {
    return this.purchaseOrdersRepository.find({
      where: { status: PaymentStatus.PENDING },
      relations: { provider: true },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<PurchaseOrder> {
    const order = await this.purchaseOrdersRepository.findOne({
      where: { id },
      relations: { provider: true },
    });
    if (!order) {
      throw new NotFoundException(`PurchaseOrder with id "${id}" not found`);
    }
    return order;
  }

  async update(id: string, dto: UpdatePurchaseOrderDto): Promise<PurchaseOrder> {
    const order = await this.findOne(id);
    Object.assign(order, dto);
    return this.purchaseOrdersRepository.save(order);
  }

  async remove(id: string): Promise<void> {
    const order = await this.findOne(id);
    await this.purchaseOrdersRepository.remove(order);
  }
}
