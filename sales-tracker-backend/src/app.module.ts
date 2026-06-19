import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TelegrafModule } from 'nestjs-telegraf';
import { Context, MiddlewareFn, session } from 'telegraf';

/** Wraps every handler in a try/catch and sends a friendly Spanish error reply. */
const globalErrorMiddleware: MiddlewareFn<Context> = async (ctx, next) => {
  try {
    await next();
  } catch (err) {
    console.error('[Bot] Error no controlado:', err);
    if (ctx.chat) {
      await ctx
        .reply('Ups, algo salió mal. Por favor intentá de nuevo. 😅')
        .catch(() => undefined);
    }
  }
};
import { CustomersModule } from './customers/customers.module';
import { ProvidersModule } from './providers/providers.module';
import { PurchaseOrdersModule } from './purchase-orders/purchase-orders.module';
import { SalesModule } from './sales/sales.module';
import { SellersModule } from './sellers/sellers.module';
import { TelegramModule } from './telegram/telegram.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        url: config.getOrThrow<string>('DATABASE_URL'),
        entities: [__dirname + '/**/*.entity{.ts,.js}'],
        migrations: [__dirname + '/migrations/*{.ts,.js}'],
        synchronize: false,
        logging: process.env.NODE_ENV !== 'production',
      }),
    }),
    TelegrafModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        token: config.getOrThrow<string>('TELEGRAM_BOT_TOKEN'),
        middlewares: [globalErrorMiddleware, session()],
      }),
    }),
    SellersModule,
    CustomersModule,
    ProvidersModule,
    SalesModule,
    PurchaseOrdersModule,
    TelegramModule,
  ],
})
export class AppModule {}
