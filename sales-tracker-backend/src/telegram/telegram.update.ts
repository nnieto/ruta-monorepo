import { Action, Command, Ctx, Start, Update } from 'nestjs-telegraf';
import { BotAction, SceneId } from './constants/scenes';
import { CANCEL_MESSAGE, MAIN_MENU_TEXT, buildMainMenu } from './constants/menus';
import { BotContext } from './interfaces/context.interface';

@Update()
export class TelegramUpdate {
  // ── Menú principal ────────────────────────────────────────────────────────

  @Start()
  async onStart(@Ctx() ctx: BotContext): Promise<void> {
    await ctx.reply(
      '¡Hola! 👋 Bienvenido al sistema de ventas. ¿Qué querés hacer hoy?',
      { parse_mode: 'HTML', ...buildMainMenu() },
    );
  }

  @Command('inicio')
  async onInicio(@Ctx() ctx: BotContext): Promise<void> {
    await ctx.reply(MAIN_MENU_TEXT, {
      parse_mode: 'HTML',
      ...buildMainMenu(),
    });
  }

  /**
   * Global /cancelar fallback: fires only when the user is NOT inside a wizard
   * scene (each wizard class owns its own @Command('cancelar') handler that
   * takes priority while the scene is active).
   */
  @Command(['cancelar', 'cancel'])
  async onCancelar(@Ctx() ctx: BotContext): Promise<void> {
    await ctx.reply(CANCEL_MESSAGE, { ...buildMainMenu() });
  }

  // ── Acciones del menú ────────────────────────────────────────────────────

  @Action(BotAction.REGISTER_SELLER)
  async onRegisterSeller(@Ctx() ctx: BotContext): Promise<void> {
    await ctx.answerCbQuery();
    await ctx.scene.enter(SceneId.REGISTER_SELLER);
  }

  @Action(BotAction.REGISTER_CUSTOMER)
  async onRegisterCustomer(@Ctx() ctx: BotContext): Promise<void> {
    await ctx.answerCbQuery();
    await ctx.scene.enter(SceneId.REGISTER_CUSTOMER);
  }

  @Action(BotAction.REGISTER_PROVIDER)
  async onRegisterProvider(@Ctx() ctx: BotContext): Promise<void> {
    await ctx.answerCbQuery();
    await ctx.scene.enter(SceneId.REGISTER_PROVIDER);
  }

  @Action(BotAction.NEW_SALE)
  async onNewSale(@Ctx() ctx: BotContext): Promise<void> {
    await ctx.answerCbQuery();
    await ctx.scene.enter(SceneId.NEW_SALE);
  }

  @Action(BotAction.NEW_PURCHASE_ORDER)
  async onNewPurchaseOrder(@Ctx() ctx: BotContext): Promise<void> {
    await ctx.answerCbQuery();
    await ctx.scene.enter(SceneId.NEW_PURCHASE_ORDER);
  }
}
