import { Action, Ctx, Update } from 'nestjs-telegraf';
import { Markup } from 'telegraf';
import { PaymentStatus } from '../../common/enums/payment-status.enum';
import { PurchaseOrdersService } from '../../purchase-orders/purchase-orders.service';
import { BotAction } from '../constants/scenes';
import { BotContext } from '../interfaces/context.interface';
import { escapeHtml, formatCOP } from '../scenes/scene.helpers';
import {
  PAGE_SIZE,
  buildNavRow,
  fmtDate,
  getCbData,
  truncate,
} from './handler.helpers';

@Update()
export class PendingOrdersHandler {
  constructor(
    private readonly purchaseOrdersService: PurchaseOrdersService,
  ) {}

  // ── Entry point from main menu ────────────────────────────────────────────

  @Action(BotAction.PENDING_PROVIDER_PAYMENTS)
  async onOpenPendingOrders(@Ctx() ctx: BotContext): Promise<void> {
    await ctx.answerCbQuery();
    await this.sendPage(ctx, 0, 'reply');
  }

  // ── Pagination ────────────────────────────────────────────────────────────

  @Action(/^orders:page:/)
  async onPaginate(@Ctx() ctx: BotContext): Promise<void> {
    const data = getCbData(ctx);
    if (!data) return;
    const page = parseInt(data.split(':')[2], 10);
    await ctx.answerCbQuery();
    await this.sendPage(ctx, page, 'edit');
  }

  // ── Mark purchase order as paid ───────────────────────────────────────────

  @Action(/^mark_order:/)
  async onMarkOrderPaid(@Ctx() ctx: BotContext): Promise<void> {
    const data = getCbData(ctx);
    if (!data) return;

    const orderId = data.slice('mark_order:'.length);
    const order = await this.purchaseOrdersService.findOne(orderId);

    await this.purchaseOrdersService.update(orderId, { status: PaymentStatus.PAID });
    await ctx.answerCbQuery('✅ ¡Marcada como pagada!');

    const product = escapeHtml(order.productBought);
    const provider = escapeHtml(order.provider.name);

    await ctx.editMessageText(
      `¡Listo! La orden de <b>${product}</b> con <b>${provider}</b> quedó marcada como pagada. ✅`,
      { parse_mode: 'HTML' },
    );
    await this.sendPage(ctx, 0, 'reply');
  }

  // ── Shared page renderer ──────────────────────────────────────────────────

  private async sendPage(
    ctx: BotContext,
    page: number,
    mode: 'reply' | 'edit',
  ): Promise<void> {
    const all = await this.purchaseOrdersService.findPending();

    if (all.length === 0) {
      const text = 'No tenés pagos pendientes con proveedores. 🙌';
      if (mode === 'edit') await ctx.editMessageText(text);
      else await ctx.reply(text);
      return;
    }

    const totalPages = Math.ceil(all.length / PAGE_SIZE);
    const p = Math.max(0, Math.min(page, totalPages - 1));
    const slice = all.slice(p * PAGE_SIZE, (p + 1) * PAGE_SIZE);

    // ── Message text ────────────────────────────────────────────────────────
    const pageInfo = totalPages > 1 ? ` — pág. ${p + 1}/${totalPages}` : '';
    const header =
      `📋 <b>Pagos pendientes a proveedores</b>` +
      ` (${all.length} en total${pageInfo}):\n\n`;

    const lines = slice.map((order, i) => {
      const n = p * PAGE_SIZE + i + 1;
      return (
        `${n}. 📦 ${escapeHtml(order.productBought)}` +
        ` | 💰 ${formatCOP(Number(order.amount))}` +
        ` | 🏭 ${escapeHtml(order.provider.name)}` +
        ` | 📅 ${fmtDate(order.createdAt)}`
      );
    });

    const text = header + lines.join('\n');

    // ── Inline keyboard ─────────────────────────────────────────────────────
    const markButtons = slice.map((order) => [
      Markup.button.callback(
        `✅ ${truncate(order.productBought, 24)}`,
        `mark_order:${order.id}`,
      ),
    ]);

    const navRow = buildNavRow('orders', p, totalPages);
    const keyboard = Markup.inlineKeyboard([
      ...markButtons,
      ...(navRow.length ? [navRow] : []),
    ]);

    const opts = { parse_mode: 'HTML' as const, ...keyboard };
    if (mode === 'edit') await ctx.editMessageText(text, opts);
    else await ctx.reply(text, opts);
  }
}
