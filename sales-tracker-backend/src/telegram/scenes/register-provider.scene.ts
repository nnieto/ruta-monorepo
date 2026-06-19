import { Command, Ctx, SceneEnter, Wizard, WizardStep } from 'nestjs-telegraf';
import { ProvidersService } from '../../providers/providers.service';
import { CANCEL_MESSAGE, buildMainMenu } from '../constants/menus';
import { SceneId } from '../constants/scenes';
import { ContactWizardCtx } from '../interfaces/context.interface';
import { buildContactSummary } from './scene.helpers';

@Wizard(SceneId.REGISTER_PROVIDER)
export class RegisterProviderScene {
  constructor(private readonly providersService: ProvidersService) {}

  @SceneEnter()
  async onEnter(@Ctx() ctx: ContactWizardCtx): Promise<void> {
    await ctx.reply('🏭 ¡Vamos a registrar un proveedor!\n\n¿Cuál es el nombre del proveedor?');
  }

  @Command(['cancelar', 'cancel'])
  async onCancel(@Ctx() ctx: ContactWizardCtx): Promise<void> {
    await ctx.scene.leave();
    await ctx.reply(CANCEL_MESSAGE, { ...buildMainMenu() });
  }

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

  @WizardStep(3)
  async onAdditionalPhone(@Ctx() ctx: ContactWizardCtx): Promise<void> {
    const text = extractText(ctx);
    if (!text) {
      await ctx.reply('Enviá el número adicional o escribí /omitir para saltarlo.');
      return;
    }
    ctx.wizard.state.additionalPhone = text === '/omitir' ? null : text;
    await ctx.reply(
      buildContactSummary('proveedor', ctx.wizard.state),
      { parse_mode: 'HTML' },
    );
    ctx.wizard.next();
  }

  @WizardStep(4)
  async onConfirmation(@Ctx() ctx: ContactWizardCtx): Promise<void> {
    const text = extractText(ctx);
    if (!text) return;

    if (isConfirmed(text)) {
      const { name, address, phone, additionalPhone } = ctx.wizard.state;
      await this.providersService.create({
        name: name!,
        address: address!,
        phone: phone!,
        ...(additionalPhone ? { additionalPhone } : {}),
      });
      await ctx.reply('✅ ¡Proveedor registrado con éxito!\n\nUsá /inicio para volver al menú principal.');
    } else {
      await ctx.reply('❌ Registro cancelado.\n\nUsá /inicio para volver al menú principal.');
    }
    await ctx.scene.leave();
  }
}

function extractText(ctx: ContactWizardCtx): string | null {
  const msg = ctx.message;
  if (!msg || !('text' in msg)) return null;
  return msg.text.trim() || null;
}

function isConfirmed(text: string): boolean {
  const lower = text.toLowerCase();
  return lower === 'sí' || lower === 'si' || lower === 's';
}
