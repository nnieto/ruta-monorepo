import { Command, Ctx, SceneEnter, Wizard, WizardStep } from 'nestjs-telegraf';
import { Scenes } from 'telegraf';
import { CustomersService } from '../../customers/customers.service';
import { SalesService } from '../../sales/sales.service';
import { SellersService } from '../../sellers/sellers.service';
import { SceneId } from '../constants/scenes';
import { CANCEL_MESSAGE, buildMainMenu } from '../constants/menus';
import {
  buildConfirmKeyboard,
  buildPickerKeyboard,
  escapeHtml,
  formatCOP,
  parseAmount,
} from './scene.helpers';

// ── Wizard state ─────────────────────────────────────────────────────────────

interface SaleWizardState {
  customerId?: string;
  customerName?: string;
  sellerId?: string;
  sellerName?: string;
  productSold?: string;
  amount?: number;
}

type SaleWizardCtx = Scenes.WizardContext & {
  wizard: { state: SaleWizardState; next: () => void; cursor: number };
};

// ── Callback data constants ───────────────────────────────────────────────────

const CB = {
  CUSTOMER_PREFIX: 'cust',
  SELLER_PREFIX: 'sell',
  CONFIRM: 'sale:confirm',
  CANCEL: 'sale:cancel',
  SCENE_CANCEL: 'scene:cancel',
} as const;

// ── Scene ─────────────────────────────────────────────────────────────────────

@Wizard(SceneId.NEW_SALE)
export class NewSaleScene {
  constructor(
    private readonly customersService: CustomersService,
    private readonly sellersService: SellersService,
    private readonly salesService: SalesService,
  ) {}

  // ── /cancelar disponible en cualquier paso ───────────────────────────────────

  @Command(['cancelar', 'cancel'])
  async onCancel(@Ctx() ctx: SaleWizardCtx): Promise<void> {
    await ctx.scene.leave();
    await ctx.reply(CANCEL_MESSAGE, { ...buildMainMenu() });
  }

  // ── Enter: mostrar lista de clientes ────────────────────────────────────────

  @SceneEnter()
  async onEnter(@Ctx() ctx: SaleWizardCtx): Promise<void> {
    const customers = await this.customersService.findAll();
    if (customers.length === 0) {
      await ctx.reply(
        '⚠️ No hay clientes registrados todavía.\nRegistrá uno primero desde /inicio.',
      );
      await ctx.scene.leave();
      return;
    }
    await ctx.reply(
      '🧑 ¿A qué cliente le estás vendiendo?',
      buildPickerKeyboard(customers, CB.CUSTOMER_PREFIX),
    );
  }

  // ── Step 0: recibir cliente → mostrar lista de vendedores ───────────────────

  @WizardStep(0)
  async onCustomerSelect(@Ctx() ctx: SaleWizardCtx): Promise<void> {
    const data = getCbData(ctx);

    if (!data) {
      await ctx.reply('Por favor, elegí un cliente de la lista de arriba. 👆');
      return;
    }

    if (data === CB.SCENE_CANCEL) {
      await ctx.answerCbQuery();
      await leaveWithCancel(ctx);
      return;
    }

    if (!data.startsWith(`${CB.CUSTOMER_PREFIX}:`)) return;

    const customerId = data.slice(CB.CUSTOMER_PREFIX.length + 1);
    const customer = await this.customersService.findOne(customerId);

    ctx.wizard.state.customerId = customerId;
    ctx.wizard.state.customerName = customer.name;
    await ctx.answerCbQuery(`✔ ${customer.name}`);

    const sellers = await this.sellersService.findAll();
    if (sellers.length === 0) {
      await ctx.reply(
        '⚠️ No hay vendedores registrados todavía.\nRegistrá uno primero desde /inicio.',
      );
      await ctx.scene.leave();
      return;
    }
    await ctx.reply(
      '👨‍💼 ¿Qué vendedor está haciendo la venta?',
      buildPickerKeyboard(sellers, CB.SELLER_PREFIX),
    );
    ctx.wizard.next();
  }

  // ── Step 1: recibir vendedor → pedir producto ────────────────────────────────

  @WizardStep(1)
  async onSellerSelect(@Ctx() ctx: SaleWizardCtx): Promise<void> {
    const data = getCbData(ctx);

    if (!data) {
      await ctx.reply('Por favor, elegí un vendedor de la lista de arriba. 👆');
      return;
    }

    if (data === CB.SCENE_CANCEL) {
      await ctx.answerCbQuery();
      await leaveWithCancel(ctx);
      return;
    }

    if (!data.startsWith(`${CB.SELLER_PREFIX}:`)) return;

    const sellerId = data.slice(CB.SELLER_PREFIX.length + 1);
    const seller = await this.sellersService.findOne(sellerId);

    ctx.wizard.state.sellerId = sellerId;
    ctx.wizard.state.sellerName = seller.name;
    await ctx.answerCbQuery(`✔ ${seller.name}`);

    await ctx.reply('📦 ¿Qué producto estás vendiendo?');
    ctx.wizard.next();
  }

  // ── Step 2: recibir producto → pedir monto ───────────────────────────────────

  @WizardStep(2)
  async onProduct(@Ctx() ctx: SaleWizardCtx): Promise<void> {
    const text = getMsgText(ctx);
    if (!text) {
      await ctx.reply('Por favor, enviá el nombre del producto como texto.');
      return;
    }
    ctx.wizard.state.productSold = text;
    await ctx.reply(
      '💵 ¿Cuánto vale la venta?\n<i>Ingresá solo el número, ej: <b>150000</b></i>',
      { parse_mode: 'HTML' },
    );
    ctx.wizard.next();
  }

  // ── Step 3: recibir monto → mostrar resumen ──────────────────────────────────

  @WizardStep(3)
  async onAmount(@Ctx() ctx: SaleWizardCtx): Promise<void> {
    const text = getMsgText(ctx);
    if (!text) {
      await ctx.reply('Por favor, enviá el valor como número.');
      return;
    }

    const amount = parseAmount(text);
    if (isNaN(amount) || amount <= 0) {
      await ctx.reply(
        'Ese no parece un valor válido. Ingresá solo el número, por ejemplo: 150000',
      );
      return;
    }
    ctx.wizard.state.amount = amount;

    const { productSold, customerName, sellerName } = ctx.wizard.state;

    await ctx.reply(
      `¡Listo! Acá está el resumen de la venta:\n\n` +
        `📦 <b>Producto:</b> ${escapeHtml(productSold!)}\n` +
        `💰 <b>Valor:</b> ${formatCOP(amount)}\n` +
        `🧑 <b>Cliente:</b> ${escapeHtml(customerName!)}\n` +
        `👨‍💼 <b>Vendedor:</b> ${escapeHtml(sellerName!)}\n\n` +
        `¿Todo bien?`,
      { parse_mode: 'HTML', ...buildConfirmKeyboard(CB.CONFIRM, CB.CANCEL) },
    );
    ctx.wizard.next();
  }

  // ── Step 4: confirmar o cancelar ─────────────────────────────────────────────

  @WizardStep(4)
  async onConfirmation(@Ctx() ctx: SaleWizardCtx): Promise<void> {
    const data = getCbData(ctx);
    if (!data) return;

    await ctx.answerCbQuery();

    if (data === CB.CONFIRM) {
      const { customerId, sellerId, productSold, amount } = ctx.wizard.state;
      await this.salesService.create({
        customerId: customerId!,
        sellerId: sellerId!,
        productSold: productSold!,
        amount: amount!,
      });
      await ctx.reply(
        '✅ ¡Venta registrada con éxito!\n\nUsá /inicio para volver al menú principal.',
      );
    } else {
      await leaveWithCancel(ctx);
      return;
    }
    await ctx.scene.leave();
  }
}

// ── Helpers locales ───────────────────────────────────────────────────────────

function getCbData(ctx: SaleWizardCtx): string | null {
  const cbq = ctx.callbackQuery;
  if (!cbq || !('data' in cbq)) return null;
  return cbq.data ?? null;
}

function getMsgText(ctx: SaleWizardCtx): string | null {
  const msg = ctx.message;
  if (!msg || !('text' in msg)) return null;
  return msg.text.trim() || null;
}

async function leaveWithCancel(ctx: SaleWizardCtx): Promise<void> {
  await ctx.reply('❌ Operación cancelada.\n\nUsá /inicio para volver al menú principal.');
  await ctx.scene.leave();
}
