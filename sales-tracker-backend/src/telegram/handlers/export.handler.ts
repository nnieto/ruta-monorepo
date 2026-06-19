import { Action, Ctx, Update } from 'nestjs-telegraf';
import { ExportService } from '../../export/export.service';
import { BotAction } from '../constants/scenes';
import { BotContext } from '../interfaces/context.interface';

/** Returns "2026-06-17" from today's date. */
function isoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

@Update()
export class ExportHandler {
  constructor(private readonly exportService: ExportService) {}

  // ── PDF export ────────────────────────────────────────────────────────────

  @Action(BotAction.EXPORT_PENDING_PDF)
  async onExportPDF(@Ctx() ctx: BotContext): Promise<void> {
    await ctx.answerCbQuery('Generando PDF...');

    try {
      const buffer = await this.exportService.generatePendingOrdersPDF();
      const filename = `pagos-pendientes-${isoDate()}.pdf`;

      await ctx.replyWithDocument(
        { source: buffer, filename },
        { caption: 'Acá tenés el reporte de pagos pendientes en PDF 📄' },
      );
    } catch {
      await ctx.reply(
        'No se pudo generar el reporte. Intentá de nuevo más tarde.',
      );
    }
  }

  // ── Excel export ──────────────────────────────────────────────────────────

  @Action(BotAction.EXPORT_PENDING_EXCEL)
  async onExportExcel(@Ctx() ctx: BotContext): Promise<void> {
    await ctx.answerCbQuery('Generando Excel...');

    try {
      const buffer = await this.exportService.generatePendingOrdersExcel();
      const filename = `pagos-pendientes-${isoDate()}.xlsx`;

      await ctx.replyWithDocument(
        { source: buffer, filename },
        { caption: 'Acá tenés el reporte de pagos pendientes en Excel 📊' },
      );
    } catch {
      await ctx.reply(
        'No se pudo generar el reporte. Intentá de nuevo más tarde.',
      );
    }
  }
}
