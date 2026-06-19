import { Markup } from 'telegraf';
import { BotContext } from '../interfaces/context.interface';

export const PAGE_SIZE = 10;

/**
 * Long Spanish date: "17 de junio de 2026"
 * Used in list displays and confirmations throughout the bot.
 */
export function fmtDate(date: Date | string): string {
  return new Intl.DateTimeFormat('es-CO', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'America/Bogota',
  }).format(new Date(date));
}

/** Truncates a string, appending … if needed. */
export function truncate(text: string, maxLen: number): string {
  return text.length > maxLen ? text.slice(0, maxLen - 1) + '…' : text;
}

/** Extracts callback_query.data from context, or returns null. */
export function getCbData(ctx: BotContext): string | null {
  const cbq = ctx.callbackQuery;
  if (!cbq || !('data' in cbq)) return null;
  return cbq.data ?? null;
}

/**
 * Builds a ⬅️ Anterior / Siguiente ➡️ navigation row.
 * Returns an empty array when there is only one page.
 */
export function buildNavRow(
  prefix: string,
  page: number,
  totalPages: number,
): ReturnType<typeof Markup.button.callback>[] {
  const row: ReturnType<typeof Markup.button.callback>[] = [];
  if (page > 0) {
    row.push(Markup.button.callback('⬅️ Anterior', `${prefix}:page:${page - 1}`));
  }
  if (page < totalPages - 1) {
    row.push(Markup.button.callback('Siguiente ➡️', `${prefix}:page:${page + 1}`));
  }
  return row;
}
