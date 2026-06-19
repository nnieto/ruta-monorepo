import { Module } from '@nestjs/common';
import { PurchaseOrdersModule } from '../purchase-orders/purchase-orders.module';
import { ExportService } from './export.service';

@Module({
  imports: [PurchaseOrdersModule],
  providers: [ExportService],
  exports: [ExportService],
})
export class ExportModule {}
