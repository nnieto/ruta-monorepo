import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { PaymentStatus } from '../common/enums/payment-status.enum';
import { Customer } from './customer.entity';
import { Seller } from './seller.entity';

@Entity('sales')
export class Sale {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  amount!: number;

  @Column({ type: 'varchar', length: 255 })
  productSold!: string;

  @Column({
    type: 'enum',
    enum: PaymentStatus,
    default: PaymentStatus.PENDING,
  })
  status!: PaymentStatus;

  @Column({ type: 'uuid' })
  customerId!: string;

  @Column({ type: 'uuid' })
  sellerId!: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;

  @ManyToOne(() => Customer, (customer) => customer.sales, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'customerId' })
  customer!: Customer;

  @ManyToOne(() => Seller, (seller) => seller.sales, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'sellerId' })
  seller!: Seller;
}
