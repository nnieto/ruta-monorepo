import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Seller } from '../entities/seller.entity';
import { CreateSellerDto } from './dto/create-seller.dto';
import { UpdateSellerDto } from './dto/update-seller.dto';

@Injectable()
export class SellersService {
  constructor(
    @InjectRepository(Seller)
    private readonly sellersRepository: Repository<Seller>,
  ) {}

  create(dto: CreateSellerDto): Promise<Seller> {
    const seller = this.sellersRepository.create(dto);
    return this.sellersRepository.save(seller);
  }

  findAll(): Promise<Seller[]> {
    return this.sellersRepository.find({ order: { createdAt: 'DESC' } });
  }

  async findOne(id: string): Promise<Seller> {
    const seller = await this.sellersRepository.findOne({ where: { id } });
    if (!seller) {
      throw new NotFoundException(`Seller with id "${id}" not found`);
    }
    return seller;
  }

  async update(id: string, dto: UpdateSellerDto): Promise<Seller> {
    const seller = await this.findOne(id);
    Object.assign(seller, dto);
    return this.sellersRepository.save(seller);
  }

  async remove(id: string): Promise<void> {
    const seller = await this.findOne(id);
    await this.sellersRepository.remove(seller);
  }
}
