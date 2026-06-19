import { Markup } from 'telegraf';
import { ContactWizardState } from '../interfaces/context.interface';

// ── Currency ──────────────────────────────────────────────────────────────────

export function formatCOP(amount: number): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Parses a user-typed amount string.
 * Accepts "150000", "150.000", "150,000", "150.000,50".
 * Returns NaN if invalid.
 */
export function parseAmount(raw: string): number {
  // Remove thousands separators (dots used in es-CO), then normalise decimal comma
  const normalised = raw.trim().replace(/\./g, '').replace(',', '.');
  return parseFloat(normalised);
}

// ── Inline keyboard builders ──────────────────────────────────────────────────

/** Builds an entity-picker keyboard from a list of { id, name } objects. */
export function buildPickerKeyboard(
  items: { id: string; name: string }[],
  callbackPrefix: string,
) {
  return Markup.inlineKeyboard([
    ...items.map((item) => [
      Markup.button.callback(item.name, `${callbackPrefix}:${item.id}`),
    ]),
    [Markup.button.callback('❌ Cancelar', 'scene:cancel')],
  ]);
}

/** Confirm / Cancel inline keyboard for sale/order summaries. */
export function buildConfirmKeyboard(confirmAction: string, cancelAction: string) {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback('✅ Confirmar', confirmAction),
      Markup.button.callback('❌ Cancelar', cancelAction),
    ],
  ]);
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function buildContactSummary(
  entityLabel: string,
  state: ContactWizardState,
): string {
  const name = escapeHtml(state.name ?? '');
  const address = escapeHtml(state.address ?? '');
  const phone = escapeHtml(state.phone ?? '');
  const addPhone = state.additionalPhone ? escapeHtml(state.additionalPhone) : 'No registrado';

  return (
    `¡Listo! Acá está el resumen del ${entityLabel}:\n\n` +
    `📋 <b>Nombre:</b> ${name}\n` +
    `📍 <b>Dirección:</b> ${address}\n` +
    `📞 <b>Teléfono:</b> ${phone}\n` +
    `📱 <b>Tel. adicional:</b> ${addPhone}\n\n` +
    `Confirmá escribiendo <b>Sí</b> o cancelá con <b>No</b>.`
  );
}
