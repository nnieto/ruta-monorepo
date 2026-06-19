import { Command, Ctx, SceneEnter, Wizard, WizardStep } from 'nestjs-telegraf';
import { SellersService } from '../../sellers/sellers.service';
import { CANCEL_MESSAGE, buildMainMenu } from '../constants/menus';
import { SceneId } from '../constants/scenes';
import { ContactWizardCtx } from '../interfaces/context.interface';
import { buildContactSummary } from './scene.helpers';

@Wizard(SceneId.REGISTER_SELLER)
export class RegisterSellerScene {
  constructor(private readonly sellersService: SellersService) {}

  // ── Step 0: enter → pedir nombre ────────────────────────────────────────────

  @SceneEnter()
  async onEnter(@Ctx() ctx: ContactWizardCtx): Promise<void> {
    await ctx.reply('👤 ¡Vamos a registrar un vendedor!\n\n¿Cuál es el nombre del vendedor?');
  }

  // ── /cancelar disponible en cualquier paso ───────────────────────────────────

  @Command(['cancelar', 'cancel'])
  async onCancel(@Ctx() ctx: ContactWizardCtx): Promise<void> {
    await ctx.scene.leave();
    await ctx.reply(CANCEL_MESSAGE, { ...buildMainMenu() });
  }

  // ── Step 0: recibir nombre → pedir dirección ─────────────────────────────────

  @WizardStep(0)
  async onName(@Ctx() ctx: ContactWizardCtx): Promise<void> {
    const text = extractText(ctx);
    if (!text) {
      await ctx.reply('Por favor, enviá el nombre como texto.');
      return;
    }
    ctx.wizard.state.name = text;
    await ctx.reply('📍 ¿Cuál es la dirección?');
    ctx.wizard.next();
  }

  // ── Step 1: recibir dirección → pedir teléfono ───────────────────────────────

  @WizardStep(1)
  async onAddress(@Ctx() ctx: ContactWizardCtx): Promise<void> {
    const text = extractText(ctx);
    if (!text) {
      await ctx.reply('Por favor, enviá la dirección como texto.');
      return;
    }
    ctx.wizard.state.address = text;
    await ctx.reply('📞 Ingresá el número de teléfono principal (obligatorio).');
    ctx.wizard.next();
  }

  // ── Step 2: recibir teléfono → pedir teléfono adicional ─────────────────────

  @WizardStep(2)
  async onPhone(@Ctx() ctx: ContactWizardCtx): Promise<void> {
    const text = extractText(ctx);
    if (!text) {
      await ctx.reply('Por favor, enviá el número de teléfono como texto.');
      return;
    }
    ctx.wizard.state.phone = text;
    await ctx.reply(
      '📱 ¿Tiene un número adicional?\nSi no, escribí <b>/omitir</b>.',
      { parse_mode: 'HTML' },
    );
    ctx.wizard.next();
  }

  // ── Step 3: recibir tel. adicional → mostrar resumen ────────────────────────

  @WizardStep(3)
  async onAdditionalPhone(@Ctx() ctx: ContactWizardCtx): Promise<void> {
    const text = extractText(ctx);
    if (!text) {
      await ctx.reply('Enviá el número adicional o escribí /omitir para saltarlo.');
      return;
    }
    ctx.wizard.state.additionalPhone = text === '/omitir' ? null : text;
    await ctx.reply(
      buildContactSummary('vendedor', ctx.wizard.state),
      { parse_mode: 'HTML' },
    );
    ctx.wizard.next();
  }

  // ── Step 4: confirmación → guardar o cancelar ────────────────────────────────

  @WizardStep(4)
  async onConfirmation(@Ctx() ctx: ContactWizardCtx): Promise<void> {
    const text = extractText(ctx);
    if (!text) return;

    if (isConfirmed(text)) {
      const { name, address, phone, additionalPhone } = ctx.wizard.state;
      await this.sellersService.create({
        name: name!,
        address: address!,
        phone: phone!,
        ...(additionalPhone ? { additionalPhone } : {}),
      });
      await ctx.reply('✅ ¡Vendedor registrado con éxito!\n\nUsá /inicio para volver al menú principal.');
    } else {
      await ctx.reply('❌ Registro cancelado.\n\nUsá /inicio para volver al menú principal.');
    }
    await ctx.scene.leave();
  }
}

// ── Helpers locales ───────────────────────────────────────────────────────────

function extractText(ctx: ContactWizardCtx): string | null {
  const msg = ctx.message;
  if (!msg || !('text' in msg)) return null;
  return msg.text.trim() || null;
}

function isConfirmed(text: string): boolean {
  const lower = text.toLowerCase();
  return lower === 'sí' || lower === 'si' || lower === 's';
}

