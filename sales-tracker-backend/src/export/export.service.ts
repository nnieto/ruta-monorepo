import { Injectable } from '@nestjs/common';
import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import { PurchaseOrder } from '../entities/purchase-order.entity';
import { PurchaseOrdersService } from '../purchase-orders/purchase-orders.service';

// ── Layout constants ──────────────────────────────────────────────────────────

/** Left margin and total usable width on an A4 page (595.28 - 2×50). */
const LEFT = 50;
const WIDTH = 495;

/** X positions of column left edges + sentinel (last entry = right boundary). */
const COL_X = [50, 200, 350, 450, 545] as const;

/** Column widths derived from COL_X. */
const COL_W = [150, 150, 100, 95] as const;

const ROW_H = 22;
const COLOR_HEADER_BG = '#1a1a2e';
const COLOR_ROW_ODD = '#f5f5f5';
const COLOR_TEXT = '#333333';
const COLOR_MUTED = '#666666';
const COLOR_BORDER = '#dddddd';

// ── Service ───────────────────────────────────────────────────────────────────

@Injectable()
export class ExportService {
  constructor(
    private readonly purchaseOrdersService: PurchaseOrdersService,
  ) {}

  async generatePendingOrdersPDF(): Promise<Buffer> {
    const orders = await this.purchaseOrdersService.findPending();
    return this.buildPDF(orders);
  }

  async generatePendingOrdersExcel(): Promise<Buffer> {
    const orders = await this.purchaseOrdersService.findPending();
    return this.buildExcel(orders);
  }

  // ── PDF ───────────────────────────────────────────────────────────────────

  private buildPDF(orders: PurchaseOrder[]): Promise<Buffer> {
    return new Promise<Buffer>((resolve, reject) => {
      const doc = new PDFDocument({ margin: LEFT, size: 'A4' });
      const chunks: Buffer[] = [];

      doc.on('data', (c: Buffer) => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // ── Title ──────────────────────────────────────────────────────────────
      doc
        .fontSize(18)
        .font('Helvetica-Bold')
        .fillColor(COLOR_HEADER_BG)
        .text('Pagos pendientes a proveedores', LEFT, 50, {
          align: 'center',
          width: WIDTH,
        });

      doc
        .fontSize(10)
        .font('Helvetica')
        .fillColor(COLOR_MUTED)
        .text(`Generado el ${this.spanishDate()}`, LEFT, doc.y + 6, {
          align: 'center',
          width: WIDTH,
        });

      const tableTop = doc.y + 20;
      let y = tableTop;

      // ── Table header row ──────────────────────────────────────────────────
      doc.rect(LEFT, y, WIDTH, ROW_H).fill(COLOR_HEADER_BG);
      (['Proveedor', 'Producto', 'Valor', 'Fecha'] as const).forEach(
        (label, i) => {
          this.pdfCell(doc, label, i, y, {
            color: '#ffffff',
            bold: true,
            align: i === 2 ? 'right' : 'left',
          });
        },
      );
      y += ROW_H;

      // ── Empty state ────────────────────────────────────────────────────────
      if (orders.length === 0) {
        doc
          .font('Helvetica')
          .fontSize(10)
          .fillColor(COLOR_MUTED)
          .text('No hay órdenes de compra pendientes.', LEFT, y + 10, {
            align: 'center',
            width: WIDTH,
          });
        doc.end();
        return;
      }

      // ── Data rows ──────────────────────────────────────────────────────────
      let total = 0;

      for (let idx = 0; idx < orders.length; idx++) {
        const order = orders[idx];

        if (y > doc.page.height - 80) {
          doc.addPage();
          y = LEFT;
        }

        total += Number(order.amount);

        doc
          .rect(LEFT, y, WIDTH, ROW_H)
          .fill(idx % 2 === 0 ? COLOR_ROW_ODD : '#ffffff');

        doc
          .strokeColor(COLOR_BORDER)
          .lineWidth(0.5)
          .moveTo(LEFT, y + ROW_H)
          .lineTo(LEFT + WIDTH, y + ROW_H)
          .stroke();

        this.pdfCell(doc, order.provider.name, 0, y);
        this.pdfCell(doc, order.productBought, 1, y);
        this.pdfCell(doc, this.fmtCOP(Number(order.amount)), 2, y, {
          align: 'right',
        });
        this.pdfCell(doc, this.fmtDate(order.createdAt), 3, y);

        y += ROW_H;
      }

      // ── Total footer row ───────────────────────────────────────────────────
      const totalY = y + 10;
      doc
        .font('Helvetica-Bold')
        .fontSize(10)
        .fillColor(COLOR_HEADER_BG)
        .text(`Total a pagar: ${this.fmtCOP(total)}`, LEFT, totalY, {
          align: 'right',
          width: WIDTH,
        });

      doc.end();
    });
  }

  /** Draws a single table cell. Does NOT advance doc cursor. */
  private pdfCell(
    doc: InstanceType<typeof PDFDocument>,
    text: string,
    colIdx: number,
    rowY: number,
    opts: {
      color?: string;
      bold?: boolean;
      align?: 'left' | 'right' | 'center';
    } = {},
  ): void {
    doc
      .font(opts.bold ? 'Helvetica-Bold' : 'Helvetica')
      .fontSize(9)
      .fillColor(opts.color ?? COLOR_TEXT)
      .text(text, COL_X[colIdx] + 4, rowY + 7, {
        width: COL_W[colIdx] - 8,
        align: opts.align ?? 'left',
        lineBreak: false,
      });
  }

  // ── Excel ─────────────────────────────────────────────────────────────────

  private async buildExcel(orders: PurchaseOrder[]): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Sales Tracker Bot';
    workbook.created = new Date();

    const sheet = workbook.addWorksheet('Pagos pendientes', {
      pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true },
    });

    // ── Column definitions ─────────────────────────────────────────────────
    sheet.columns = [
      { header: 'Proveedor', key: 'provider', width: 28 },
      { header: 'Producto', key: 'product', width: 30 },
      { header: 'Valor', key: 'amount', width: 18 },
      { header: 'Fecha', key: 'date', width: 14 },
    ];

    // ── Header row style ───────────────────────────────────────────────────
    const headerRow = sheet.getRow(1);
    headerRow.height = 22;
    headerRow.font = { bold: true, size: 11, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1A1A2E' },
    };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' };
    headerRow.eachCell({ includeEmpty: true }, (cell) => {
      cell.border = this.thinBorder();
    });

    // ── Data rows ──────────────────────────────────────────────────────────
    orders.forEach((order, idx) => {
      const row = sheet.addRow({
        provider: order.provider.name,
        product: order.productBought,
        amount: Number(order.amount),
        date: this.fmtDate(order.createdAt),
      });
      row.height = 18;
      row.alignment = { vertical: 'middle' };

      // Alternate row background
      if (idx % 2 === 0) {
        row.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFF5F5F5' },
        };
      }

      // Currency format for Valor column
      row.getCell('amount').numFmt = '"$"#,##0';
      row.getCell('amount').alignment = { horizontal: 'right', vertical: 'middle' };

      row.eachCell({ includeEmpty: true }, (cell) => {
        cell.border = this.thinBorder();
      });
    });

    // ── Total row ──────────────────────────────────────────────────────────
    const lastDataRowNum = orders.length + 1; // 1-indexed; row 1 = header
    const totalRow = sheet.addRow({
      provider: 'Total',
      product: '',
      amount:
        orders.length > 0
          ? { formula: `SUM(C2:C${lastDataRowNum})` }
          : 0,
      date: '',
    });
    totalRow.height = 20;
    totalRow.font = { bold: true, size: 11 };
    totalRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE3ECF7' },
    };
    totalRow.getCell('amount').numFmt = '"$"#,##0';
    totalRow.getCell('amount').alignment = {
      horizontal: 'right',
      vertical: 'middle',
    };
    totalRow.eachCell({ includeEmpty: true }, (cell) => {
      cell.border = this.thinBorder();
    });

    // ── Sheet title row above headers ──────────────────────────────────────
    sheet.spliceRows(1, 0, []);       // insert blank row at position 1
    sheet.mergeCells('A1:D1');
    const titleCell = sheet.getCell('A1');
    titleCell.value = `Pagos pendientes a proveedores — Generado el ${this.spanishDate()}`;
    titleCell.font = { bold: true, size: 13, color: { argb: 'FF1A1A2E' } };
    titleCell.alignment = { vertical: 'middle', horizontal: 'center' };
    titleCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE3ECF7' },
    };
    sheet.getRow(1).height = 28;

    const raw = await workbook.xlsx.writeBuffer();
    return Buffer.from(raw as ArrayBuffer);
  }

  /** Thin border for all four sides. */
  private thinBorder(): Partial<ExcelJS.Borders> {
    const s: ExcelJS.Border = { style: 'thin', color: { argb: 'FFDDDDDD' } };
    return { top: s, left: s, bottom: s, right: s };
  }

  // ── Formatting helpers ────────────────────────────────────────────────────

  /** "17 de junio de 2026" */
  private spanishDate(): string {
    return new Intl.DateTimeFormat('es-CO', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'America/Bogota',
    }).format(new Date());
  }

  /** "17 de junio de 2026" */
  private fmtDate(date: Date | string): string {
    return new Intl.DateTimeFormat('es-CO', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'America/Bogota',
    }).format(new Date(date));
  }

  /** "$150.000" (Colombian peso, no decimals) */
  private fmtCOP(amount: number): string {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  }
}
