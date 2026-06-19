import { Command, Ctx, SceneEnter, Wizard, WizardStep } from 'nestjs-telegraf';
import { Scenes } from 'telegraf';
import { ProvidersService } from '../../providers/providers.service';
import { PurchaseOrdersService } from '../../purchase-orders/purchase-orders.service';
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

interface PurchaseOrderWizardState {
  providerId?: string;
  providerName?: string;
  productBought?: string;
  amount?: number;
}

type PurchaseOrderWizardCtx = Scenes.WizardContext & {
  wizard: {
    state: PurchaseOrderWizardState;
    next: () => void;
    cursor: number;
  };
};

// ── Callback data constants ───────────────────────────────────────────────────

const CB = {
  PROVIDER_PREFIX: 'prov',
  CONFIRM: 'po:confirm',
  CANCEL: 'po:cancel',
  SCENE_CANCEL: 'scene:cancel',
} as const;

// ── Scene ─────────────────────────────────────────────────────────────────────

@Wizard(SceneId.NEW_PURCHASE_ORDER)
export class NewPurchaseOrderScene {
  constructor(
    private readonly providersService: ProvidersService,
    private readonly purchaseOrdersService: PurchaseOrdersService,
  ) {}

  // ── /cancelar disponible en cualquier paso ───────────────────────────────────

  @Command(['cancelar', 'cancel'])
  async onCancel(@Ctx() ctx: PurchaseOrderWizardCtx): Promise<void> {
    await ctx.scene.leave();
    await ctx.reply(CANCEL_MESSAGE, { ...buildMainMenu() });
  }

  // ── Enter: mostrar lista de proveedores ─────────────────────────────────────

  @SceneEnter()
  async onEnter(@Ctx() ctx: PurchaseOrderWizardCtx): Promise<void> {
    const providers = await this.providersService.findAll();
    if (providers.length === 0) {
      await ctx.reply(
        '⚠️ No hay proveedores registrados todavía.\nRegistrá uno primero desde /inicio.',
      );
      await ctx.scene.leave();
      return;
    }
    await ctx.reply(
      '🏭 ¿A qué proveedor le estás comprando?',
      buildPickerKeyboard(providers, CB.PROVIDER_PREFIX),
    );
  }

  // ── Step 0: recibir proveedor → pedir producto ───────────────────────────────

  @WizardStep(0)
  async onProviderSelect(@Ctx() ctx: PurchaseOrderWizardCtx): Promise<void> {
    const data = getCbData(ctx);

    if (!data) {
      await ctx.reply('Por favor, elegí un proveedor de la lista de arriba. 👆');
      return;
    }

    if (data === CB.SCENE_CANCEL) {
      await ctx.answerCbQuery();
      await leaveWithCancel(ctx);
      return;
    }

    if (!data.startsWith(`${CB.PROVIDER_PREFIX}:`)) return;

    const providerId = data.slice(CB.PROVIDER_PREFIX.length + 1);
    const provider = await this.providersService.findOne(providerId);

    ctx.wizard.state.providerId = providerId;
    ctx.wizard.state.providerName = provider.name;
    await ctx.answerCbQuery(`✔ ${provider.name}`);

    await ctx.reply('📦 ¿Qué producto estás comprando?');
    ctx.wizard.next();
  }

  // ── Step 1: recibir producto → pedir monto ───────────────────────────────────

  @WizardStep(1)
  async onProduct(@Ctx() ctx: PurchaseOrderWizardCtx): Promise<void> {
    const text = getMsgText(ctx);
    if (!text) {
      await ctx.reply('Por favor, enviá el nombre del producto como texto.');
      return;
    }
    ctx.wizard.state.productBought = text;
    await ctx.reply(
      '💵 ¿Cuánto vale la orden?\n<i>Ingresá solo el número, ej: <b>320000</b></i>',
      { parse_mode: 'HTML' },
    );
    ctx.wizard.next();
  }

  // ── Step 2: recibir monto → mostrar resumen ──────────────────────────────────

  @WizardStep(2)
  async onAmount(@Ctx() ctx: PurchaseOrderWizardCtx): Promise<void> {
    const text = getMsgText(ctx);
    if (!text) {
      await ctx.reply('Por favor, enviá el valor como número.');
      return;
    }

    const amount = parseAmount(text);
    if (isNaN(amount) || amount <= 0) {
      await ctx.reply(
        'Ese no parece un valor válido. Ingresá solo el número, por ejemplo: 320000',
      );
      return;
    }
    ctx.wizard.state.amount = amount;

    const { productBought, providerName } = ctx.wizard.state;

    await ctx.reply(
      `¡Listo! Acá está el resumen de la orden de compra:\n\n` +
        `📦 <b>Producto:</b> ${escapeHtml(productBought!)}\n` +
        `💰 <b>Valor:</b> ${formatCOP(amount)}\n` +
        `🏭 <b>Proveedor:</b> ${escapeHtml(providerName!)}\n\n` +
        `¿Todo bien?`,
      { parse_mode: 'HTML', ...buildConfirmKeyboard(CB.CONFIRM, CB.CANCEL) },
    );
    ctx.wizard.next();
  }

  // ── Step 3: confirmar o cancelar ─────────────────────────────────────────────

  @WizardStep(3)
  async onConfirmation(@Ctx() ctx: PurchaseOrderWizardCtx): Promise<void> {
    const data = getCbData(ctx);
    if (!data) return;

    await ctx.answerCbQuery();

    if (data === CB.CONFIRM) {
      const { providerId, productBought, amount } = ctx.wizard.state;
      await this.purchaseOrdersService.create({
        providerId: providerId!,
        productBought: productBought!,
        amount: amount!,
      });
      await ctx.reply(
        '✅ ¡Orden de compra registrada con éxito!\n\nUsá /inicio para volver al menú principal.',
      );
    } else {
      await leaveWithCancel(ctx);
      return;
    }
    await ctx.scene.leave();
  }
}

// ── Helpers locales ───────────────────────────────────────────────────────────

function getCbData(ctx: PurchaseOrderWizardCtx): string | null {
  const cbq = ctx.callbackQuery;
  if (!cbq || !('data' in cbq)) return null;
  return cbq.data ?? null;
}

function getMsgText(ctx: PurchaseOrderWizardCtx): string | null {
  const msg = ctx.message;
  if (!msg || !('text' in msg)) return null;
  return msg.text.trim() || null;
}

async function leaveWithCancel(ctx: PurchaseOrderWizardCtx): Promise<void> {
  await ctx.reply('❌ Operación cancelada.\n\nUsá /inicio para volver al menú principal.');
  await ctx.scene.leave();
}
