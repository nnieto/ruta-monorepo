import { Action, Ctx, Update } from 'nestjs-telegraf';
import { Markup } from 'telegraf';
import { PaymentStatus } from '../../common/enums/payment-status.enum';
import { SalesService } from '../../sales/sales.service';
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
export class PendingSalesHandler {
  constructor(private readonly salesService: SalesService) {}

  // ── Entry point from main menu ────────────────────────────────────────────

  @Action(BotAction.PENDING_SALES)
  async onOpenPendingSales(@Ctx() ctx: BotContext): Promise<void> {
    await ctx.answerCbQuery();
    await this.sendPage(ctx, 0, 'reply');
  }

  // ── Pagination ────────────────────────────────────────────────────────────

  @Action(/^sales:page:/)
  async onPaginate(@Ctx() ctx: BotContext): Promise<void> {
    const data = getCbData(ctx);
    if (!data) return;
    const page = parseInt(data.split(':')[2], 10);
    await ctx.answerCbQuery();
    await this.sendPage(ctx, page, 'edit');
  }

  // ── Mark sale as paid ─────────────────────────────────────────────────────

  @Action(/^mark_sale:/)
  async onMarkSalePaid(@Ctx() ctx: BotContext): Promise<void> {
    const data = getCbData(ctx);
    if (!data) return;

    const saleId = data.slice('mark_sale:'.length);
    const sale = await this.salesService.findOne(saleId);

    await this.salesService.update(saleId, { status: PaymentStatus.PAID });
    await ctx.answerCbQuery('✅ ¡Marcada como pagada!');

    // Replace the list message with the confirmation, then show fresh list.
    await ctx.editMessageText(
      `¡Perfecto! La venta de <b>${escapeHtml(sale.productSold)}</b> quedó marcada como pagada. 🎉`,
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
    const all = await this.salesService.findPending();

    if (all.length === 0) {
      const text = 'No hay ventas pendientes de cobro por ahora. 👌';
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
      `📋 <b>Ventas pendientes de cobro</b>` +
      ` (${all.length} en total${pageInfo}):\n\n`;

    const lines = slice.map((sale, i) => {
      const n = p * PAGE_SIZE + i + 1;
      return (
        `${n}. 📦 ${escapeHtml(sale.productSold)}` +
        ` | 💰 ${formatCOP(Number(sale.amount))}` +
        ` | 👤 ${escapeHtml(sale.customer.name)}` +
        ` | 📅 ${fmtDate(sale.createdAt)}`
      );
    });

    const text = header + lines.join('\n');

    // ── Inline keyboard ─────────────────────────────────────────────────────
    const markButtons = slice.map((sale) => [
      Markup.button.callback(
        `✅ ${truncate(sale.productSold, 24)}`,
        `mark_sale:${sale.id}`,
      ),
    ]);

    const navRow = buildNavRow('sales', p, totalPages);
    const keyboard = Markup.inlineKeyboard([
      ...markButtons,
      ...(navRow.length ? [navRow] : []),
    ]);

    const opts = { parse_mode: 'HTML' as const, ...keyboard };
    if (mode === 'edit') await ctx.editMessageText(text, opts);
    else await ctx.reply(text, opts);
  }
}
