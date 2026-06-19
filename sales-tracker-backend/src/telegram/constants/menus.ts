import { Markup } from 'telegraf';
import { BotAction } from './scenes';

export const MAIN_MENU_TEXT =
  '¿Qué querés hacer hoy? Elegí una opción del menú:';

export const CANCEL_MESSAGE =
  'Operación cancelada. Volvés al menú principal. 🏠';

export function buildMainMenu() {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback('👤 Registrar vendedor', BotAction.REGISTER_SELLER),
      Markup.button.callback('🧑 Registrar cliente', BotAction.REGISTER_CUSTOMER),
    ],
    [
      Markup.button.callback('🏭 Registrar proveedor', BotAction.REGISTER_PROVIDER),
    ],
    [
      Markup.button.callback('💰 Nueva venta', BotAction.NEW_SALE),
      Markup.button.callback('📦 Nueva orden de compra', BotAction.NEW_PURCHASE_ORDER),
    ],
    [
      Markup.button.callback('⏳ Pagos pendientes (proveedores)', BotAction.PENDING_PROVIDER_PAYMENTS),
    ],
    [
      Markup.button.callback('📊 Ventas pendientes de cobro', BotAction.PENDING_SALES),
    ],
    [
      Markup.button.callback('📄 Exportar pendientes PDF', BotAction.EXPORT_PENDING_PDF),
      Markup.button.callback('📊 Exportar pendientes Excel', BotAction.EXPORT_PENDING_EXCEL),
    ],
  ]);
}
