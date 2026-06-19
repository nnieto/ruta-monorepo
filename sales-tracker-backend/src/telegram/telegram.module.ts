import { Module } from '@nestjs/common';
import { CustomersModule } from '../customers/customers.module';
import { ExportModule } from '../export/export.module';
import { ProvidersModule } from '../providers/providers.module';
import { PurchaseOrdersModule } from '../purchase-orders/purchase-orders.module';
import { SalesModule } from '../sales/sales.module';
import { SellersModule } from '../sellers/sellers.module';
import { ExportHandler } from './handlers/export.handler';
import { PendingOrdersHandler } from './handlers/pending-orders.handler';
import { PendingSalesHandler } from './handlers/pending-sales.handler';
import { NewPurchaseOrderScene } from './scenes/new-purchase-order.scene';
import { NewSaleScene } from './scenes/new-sale.scene';
import { RegisterCustomerScene } from './scenes/register-customer.scene';
import { RegisterProviderScene } from './scenes/register-provider.scene';
import { RegisterSellerScene } from './scenes/register-seller.scene';
import { TelegramUpdate } from './telegram.update';

@Module({
  imports: [
    SellersModule,
    CustomersModule,
    ProvidersModule,
    SalesModule,
    PurchaseOrdersModule,
    ExportModule,
  ],
  providers: [
    TelegramUpdate,
    // Wizard scenes
    RegisterSellerScene,
    RegisterCustomerScene,
    RegisterProviderScene,
    NewSaleScene,
    NewPurchaseOrderScene,
    // List + action handlers
    PendingSalesHandler,
    PendingOrdersHandler,
    ExportHandler,
  ],
})
export class TelegramModule {}
