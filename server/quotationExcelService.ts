import fs from 'fs';
import path from 'path';
import ExcelJS from 'exceljs';
import {
  BLUESTREAM_COMPANY_INFO,
  calcQuotationTotals,
  formatFormalDate,
  QUOTATION_NOTES_BULLETS,
  STANDARD_GENERAL_TERMS,
  STANDARD_TERMS_ITEMS,
  type Quotation,
} from '../src/data/quotations.ts';

function resolveLocalImagePath(imgUrl?: string): string | null {
  if (!imgUrl) return null;
  if (imgUrl.startsWith('/assets/')) {
    const cleanRel = imgUrl.replace(/^\/+/, '');
    const candidate = path.resolve(process.cwd(), 'public', cleanRel);
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }
  return null;
}

function getPngDimensions(filePath: string): { width: number; height: number } {
  try {
    const buf = fs.readFileSync(filePath);
    // PNG IHDR starts at byte 16 (width uint32BE, height uint32BE)
    if (buf.length >= 24 && buf[0] === 0x89 && buf[1] === 0x50) {
      return {
        width: buf.readUInt32BE(16) || 120,
        height: buf.readUInt32BE(20) || 120,
      };
    }
  } catch {
    // ignore
  }
  return { width: 120, height: 120 };
}

export async function buildQuotationExcel(quotation: Quotation): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = BLUESTREAM_COMPANY_INFO.name;
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Sales Quotation', {
    views: [{ showGridLines: true }],
    pageSetup: {
      paperSize: 9, // A4
      orientation: 'portrait',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
    },
  });

  // 7-column layout matching Bluestream Sales Quotation (narrow rotated TYPE & ITEM columns)
  sheet.columns = [
    { key: 'sr', width: 7 },
    { key: 'type', width: 8 },
    { key: 'item', width: 9 },
    { key: 'description', width: 58 },
    { key: 'qty', width: 13 },
    { key: 'unitPrice', width: 19 },
    { key: 'total', width: 19 },
  ];

  const MAROON = 'FF800000';
  const AMBER_BORDER = 'FFB45309';
  const SOFT_BG = 'FFFFFBF5';
  const DARK_TEXT = 'FF111827';

  const thinAmberBorder: Partial<ExcelJS.Borders> = {
    top: { style: 'thin', color: { argb: AMBER_BORDER } },
    left: { style: 'thin', color: { argb: AMBER_BORDER } },
    bottom: { style: 'thin', color: { argb: AMBER_BORDER } },
    right: { style: 'thin', color: { argb: AMBER_BORDER } },
  };

  // Row 1-2: Logo Banner
  sheet.getRow(1).height = 24;
  sheet.getRow(2).height = 14;
  const logoPath = resolveLocalImagePath(BLUESTREAM_COMPANY_INFO.logoPath);
  if (logoPath) {
    const logoId = workbook.addImage({
      filename: logoPath,
      extension: 'png',
    });
    sheet.addImage(logoId, {
      tl: { col: 5.1, row: 0.2 },
      ext: { width: 199, height: 20 },
    });
  } else {
    sheet.mergeCells('F1:G1');
    const logoCell = sheet.getCell('F1');
    logoCell.value = 'BLUESTREAM';
    logoCell.font = { bold: true, size: 15, color: { argb: DARK_TEXT } };
    logoCell.alignment = { horizontal: 'right', vertical: 'middle' };
  }

  // Row 3-6: SALES QUOTATION & Metadata block
  sheet.mergeCells('A3:D3');
  const titleCell = sheet.getCell('A3');
  titleCell.value = 'SALES QUOTATION';
  titleCell.font = { bold: true, size: 16, color: { argb: MAROON } };
  titleCell.alignment = { vertical: 'middle' };
  sheet.getRow(3).height = 24;

  sheet.mergeCells('A4:D4');
  const noCell = sheet.getCell('A4');
  noCell.value = `No.${quotation.id}`;
  noCell.font = { bold: true, size: 10.5, color: { argb: DARK_TEXT } };

  const metaPairs: Array<[string, string]> = [
    ['Date:', formatFormalDate(quotation.date)],
    ['Name:', quotation.attention || '—'],
    ['Email:', quotation.clientEmail || '—'],
    ['Mob:', quotation.clientPhone || '—'],
  ];
  metaPairs.forEach(([label, val], idx) => {
    const r = 3 + idx;
    sheet.mergeCells(`E${r}:G${r}`);
    const c = sheet.getCell(`E${r}`);
    c.value = `${label} ${val}`;
    c.font = { size: 10, color: { argb: DARK_TEXT } };
    c.alignment = { horizontal: 'left', vertical: 'middle' };
  });

  // Top divider under row 6
  for (let col = 1; col <= 7; col++) {
    sheet.getCell(2, col).border = {
      bottom: { style: 'medium', color: { argb: MAROON } },
    };
    sheet.getCell(6, col).border = {
      bottom: { style: 'medium', color: { argb: MAROON } },
    };
  }

  // Row 7-10: QUOTATION FROM
  sheet.mergeCells('A7:G7');
  const fromHdr = sheet.getCell('A7');
  fromHdr.value = 'QUOTATION FROM :';
  fromHdr.font = { bold: true, size: 10, color: { argb: MAROON } };

  sheet.mergeCells('A8:G8');
  sheet.getCell('A8').value = BLUESTREAM_COMPANY_INFO.name;
  sheet.getCell('A8').font = { bold: true, size: 10.5, color: { argb: DARK_TEXT } };

  sheet.mergeCells('A9:G9');
  sheet.getCell('A9').value = BLUESTREAM_COMPANY_INFO.addressLine1;
  sheet.getCell('A9').font = { size: 10, color: { argb: DARK_TEXT } };

  sheet.mergeCells('A10:G10');
  sheet.getCell('A10').value = BLUESTREAM_COMPANY_INFO.addressLine2;
  sheet.getCell('A10').font = { size: 10, color: { argb: DARK_TEXT } };
  for (let col = 1; col <= 7; col++) {
    sheet.getCell(10, col).border = {
      bottom: { style: 'medium', color: { argb: MAROON } },
    };
  }

  // Row 11-13: PROJECT / CLIENT / STATUS
  const projRows: Array<[string, string]> = [
    ['PROJECT', quotation.project || '—'],
    ['CLIENT', quotation.company || 'Unnamed Customer'],
    ['STATUS', quotation.statusLabel || 'Job in hand'],
  ];
  projRows.forEach(([label, val], idx) => {
    const r = 11 + idx;
    sheet.mergeCells(`A${r}:B${r}`);
    const lblCell = sheet.getCell(`A${r}`);
    lblCell.value = label;
    lblCell.font = { bold: true, size: 10, color: { argb: MAROON } };
    lblCell.alignment = { vertical: 'middle' };

    sheet.mergeCells(`C${r}:G${r}`);
    const valCell = sheet.getCell(`C${r}`);
    valCell.value = val;
    valCell.font = { bold: idx === 1, size: 10, color: { argb: DARK_TEXT } };
    valCell.alignment = { vertical: 'middle' };
    sheet.getRow(r).height = 20;
  });

  // Row 14: SCOPE OF WORK Banner
  const scopeRowIdx = 14;
  sheet.mergeCells(`A${scopeRowIdx}:G${scopeRowIdx}`);
  const scopeCell = sheet.getCell(`A${scopeRowIdx}`);
  scopeCell.value =
    quotation.scopeOfWork || 'SCOPE OF WORK: SUPPLY OF URBAN STREET FURNITURE';
  scopeCell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: MAROON },
  };
  scopeCell.font = { bold: true, size: 10.5, color: { argb: 'FFFFFFFF' } };
  scopeCell.alignment = { horizontal: 'center', vertical: 'middle' };
  sheet.getRow(scopeRowIdx).height = 24;

  // Row 15: Table Headers
  const hdrRowIdx = 15;
  const headers = [
    'SR',
    'TYPE',
    'ITEM',
    'DESCRIPTION',
    'QTY',
    'UNIT SELLING PRICE',
    'TOTAL (AED)',
  ];
  const hdrRow = sheet.getRow(hdrRowIdx);
  hdrRow.values = headers;
  hdrRow.height = 22;
  hdrRow.eachCell((cell) => {
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: MAROON },
    };
    cell.font = { bold: true, size: 9, color: { argb: 'FFFFFFFF' } };
    cell.alignment = {
      horizontal: 'center',
      vertical: 'middle',
      wrapText: true,
    };
    cell.border = thinAmberBorder;
  });

  // Line Item Rows
  let currentRow = hdrRowIdx + 1;
  const firstLineRow = currentRow;

  quotation.lines.forEach((line, idx) => {
    const r = currentRow;
    const row = sheet.getRow(r);
    const titleText = line.name || line.itemLabel || line.sku;
    const specText =
      line.description && line.description !== line.name
        ? line.description
        : '';
    const fullDesc = [titleText, specText].filter(Boolean).join('\n');

    const imgPath1 = resolveLocalImagePath(line.image);
    const imgPath2 = resolveLocalImagePath(line.secondaryImage);
    const hasImages = Boolean(imgPath1 || imgPath2);

    const typeStr = line.type || 'Street Furniture';
    const itemStr =
      line.sku && line.sku !== line.itemLabel
        ? `${line.itemLabel || line.sku} (${line.sku})`
        : line.itemLabel || line.sku;
    const verticalMinH = Math.min(
      140,
      Math.max(typeStr.length, itemStr.length) * 5.2 + 12,
    );

    const descLineCount = Math.max(
      2,
      fullDesc.split('\n').length + Math.ceil(fullDesc.length / 54),
    );
    row.height = hasImages
      ? Math.max(122, verticalMinH, descLineCount * 15 + 90)
      : Math.max(54, verticalMinH, descLineCount * 16 + 12);

    row.getCell(1).value = idx + 1;
    row.getCell(2).value = typeStr;
    row.getCell(3).value = itemStr;
    row.getCell(4).value = specText
      ? {
          richText: [
            {
              font: { bold: true, underline: true, size: 9.5, color: { argb: DARK_TEXT } },
              text: `${titleText}\n`,
            },
            {
              font: { bold: false, underline: false, size: 9.5, color: { argb: DARK_TEXT } },
              text: specText,
            },
          ],
        }
      : {
          richText: [
            {
              font: { bold: true, underline: true, size: 9.5, color: { argb: DARK_TEXT } },
              text: titleText,
            },
          ],
        };
    row.getCell(5).value = `${line.qty} ${line.unit || 'Nos'}`;
    row.getCell(6).value = line.rate;
    row.getCell(7).value = {
      formula: `=${line.qty}*F${r}`,
      result: line.qty * line.rate,
    };

    row.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
    row.getCell(2).alignment = {
      textRotation: 90,
      horizontal: 'center',
      vertical: 'middle',
      wrapText: true,
    };
    row.getCell(3).alignment = {
      textRotation: 90,
      horizontal: 'center',
      vertical: 'middle',
      wrapText: true,
    };
    row.getCell(4).alignment = {
      horizontal: 'left',
      vertical: 'top',
      wrapText: true,
    };
    row.getCell(5).alignment = { horizontal: 'center', vertical: 'middle' };
    row.getCell(6).alignment = { horizontal: 'center', vertical: 'middle' };
    row.getCell(7).alignment = { horizontal: 'center', vertical: 'middle' };

    row.getCell(6).numFmt = '"AED"#,##0.00';
    row.getCell(7).numFmt = '"AED"#,##0.00';

    for (let col = 1; col <= 7; col++) {
      const cell = row.getCell(col);
      cell.font = { size: 9.5, color: { argb: DARK_TEXT } };
      cell.border = thinAmberBorder;
      if (idx % 2 === 1) {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: SOFT_BG },
        };
      }
    }
    row.getCell(7).font = { bold: true, size: 9.5, color: { argb: DARK_TEXT } };

    // Embed product image(s) inside Description column (col 3 -> 0-indexed col 3)
    const embedThumbnail = (imgFile: string, colOffset: number) => {
      const dims = getPngDimensions(imgFile);
      const maxW = 86;
      const maxH = 74;
      const scale = Math.min(maxW / dims.width, maxH / dims.height, 1);
      const w = Math.max(24, Math.round(dims.width * scale));
      const h = Math.max(24, Math.round(dims.height * scale));
      const imgId = workbook.addImage({
        filename: imgFile,
        extension: 'png',
      });
      sheet.addImage(imgId, {
        tl: { col: 3 + colOffset, row: r - 1 + 0.44 },
        ext: { width: w, height: h },
      });
    };

    if (imgPath1) embedThumbnail(imgPath1, 0.12);
    if (imgPath2) embedThumbnail(imgPath2, 0.55);

    currentRow++;
  });

  if (quotation.lines.length === 0) {
    sheet.mergeCells(`A${currentRow}:G${currentRow}`);
    const emptyCell = sheet.getCell(`A${currentRow}`);
    emptyCell.value = 'No line items added.';
    emptyCell.alignment = { horizontal: 'center', vertical: 'middle' };
    emptyCell.border = thinAmberBorder;
    sheet.getRow(currentRow).height = 24;
    currentRow++;
  }

  const lastLineRow = Math.max(firstLineRow, currentRow - 1);
  const totals = calcQuotationTotals(quotation);

  // Totals rows
  const subRowIdx = currentRow;
  sheet.mergeCells(`A${subRowIdx}:F${subRowIdx}`);
  sheet.getCell(`A${subRowIdx}`).value = 'Subtotal';
  sheet.getCell(`A${subRowIdx}`).alignment = { horizontal: 'right', vertical: 'middle' };
  sheet.getCell(`A${subRowIdx}`).font = { bold: true, size: 10, color: { argb: DARK_TEXT } };
  sheet.getCell(`G${subRowIdx}`).value =
    quotation.lines.length > 0
      ? { formula: `=SUM(G${firstLineRow}:G${lastLineRow})`, result: totals.subtotal }
      : 0;
  sheet.getCell(`G${subRowIdx}`).numFmt = '"AED"#,##0.00';
  sheet.getCell(`G${subRowIdx}`).font = { bold: true, size: 10, color: { argb: DARK_TEXT } };
  sheet.getCell(`G${subRowIdx}`).alignment = { horizontal: 'center', vertical: 'middle' };
  for (let c = 1; c <= 7; c++) sheet.getCell(subRowIdx, c).border = thinAmberBorder;
  sheet.getRow(subRowIdx).height = 20;
  currentRow++;

  let taxableRef = `G${subRowIdx}`;
  if (quotation.discountPct > 0) {
    const discRowIdx = currentRow;
    sheet.mergeCells(`A${discRowIdx}:F${discRowIdx}`);
    sheet.getCell(`A${discRowIdx}`).value = `Discount (${quotation.discountPct}%)`;
    sheet.getCell(`A${discRowIdx}`).alignment = { horizontal: 'right', vertical: 'middle' };
    sheet.getCell(`A${discRowIdx}`).font = { bold: true, size: 10, color: { argb: DARK_TEXT } };
    sheet.getCell(`G${discRowIdx}`).value = {
      formula: `=-G${subRowIdx}*${quotation.discountPct / 100}`,
      result: -totals.discountAmt,
    };
    sheet.getCell(`G${discRowIdx}`).numFmt = '"AED"#,##0.00';
    sheet.getCell(`G${discRowIdx}`).alignment = { horizontal: 'center', vertical: 'middle' };
    for (let c = 1; c <= 7; c++) sheet.getCell(discRowIdx, c).border = thinAmberBorder;
    sheet.getRow(discRowIdx).height = 20;
    currentRow++;

    const afterDiscIdx = currentRow;
    sheet.mergeCells(`A${afterDiscIdx}:F${afterDiscIdx}`);
    sheet.getCell(`A${afterDiscIdx}`).value = 'Total After Discount';
    sheet.getCell(`A${afterDiscIdx}`).alignment = { horizontal: 'right', vertical: 'middle' };
    sheet.getCell(`A${afterDiscIdx}`).font = { bold: true, size: 10, color: { argb: DARK_TEXT } };
    sheet.getCell(`G${afterDiscIdx}`).value = {
      formula: `=G${subRowIdx}+G${discRowIdx}`,
      result: totals.afterDiscount,
    };
    sheet.getCell(`G${afterDiscIdx}`).numFmt = '"AED"#,##0.00';
    sheet.getCell(`G${afterDiscIdx}`).alignment = { horizontal: 'center', vertical: 'middle' };
    for (let c = 1; c <= 7; c++) sheet.getCell(afterDiscIdx, c).border = thinAmberBorder;
    sheet.getRow(afterDiscIdx).height = 20;
    taxableRef = `G${afterDiscIdx}`;
    currentRow++;
  }

  const vatRowIdx = currentRow;
  sheet.mergeCells(`A${vatRowIdx}:F${vatRowIdx}`);
  sheet.getCell(`A${vatRowIdx}`).value = `VAT ${quotation.vatPct}%`;
  sheet.getCell(`A${vatRowIdx}`).alignment = { horizontal: 'right', vertical: 'middle' };
  sheet.getCell(`A${vatRowIdx}`).font = { bold: true, size: 10, color: { argb: DARK_TEXT } };
  sheet.getCell(`G${vatRowIdx}`).value = {
    formula: `=${taxableRef}*${(quotation.vatPct || 0) / 100}`,
    result: totals.vatAmt,
  };
  sheet.getCell(`G${vatRowIdx}`).numFmt = '"AED"#,##0.00';
  sheet.getCell(`G${vatRowIdx}`).font = { bold: true, size: 10, color: { argb: DARK_TEXT } };
  sheet.getCell(`G${vatRowIdx}`).alignment = { horizontal: 'center', vertical: 'middle' };
  for (let c = 1; c <= 7; c++) sheet.getCell(vatRowIdx, c).border = thinAmberBorder;
  sheet.getRow(vatRowIdx).height = 20;
  currentRow++;

  const grandRowIdx = currentRow;
  sheet.mergeCells(`A${grandRowIdx}:F${grandRowIdx}`);
  sheet.getCell(`A${grandRowIdx}`).value = 'Total Value in AED';
  sheet.getCell(`A${grandRowIdx}`).alignment = { horizontal: 'right', vertical: 'middle' };
  sheet.getCell(`A${grandRowIdx}`).font = { bold: true, size: 10.5, color: { argb: DARK_TEXT } };
  sheet.getCell(`G${grandRowIdx}`).value = {
    formula: `=${taxableRef}+G${vatRowIdx}`,
    result: totals.grandTotal,
  };
  sheet.getCell(`G${grandRowIdx}`).numFmt = '"AED"#,##0.00';
  sheet.getCell(`G${grandRowIdx}`).font = { bold: true, size: 10.5, color: { argb: DARK_TEXT } };
  sheet.getCell(`G${grandRowIdx}`).alignment = { horizontal: 'center', vertical: 'middle' };
  for (let c = 1; c <= 7; c++) sheet.getCell(grandRowIdx, c).border = thinAmberBorder;
  sheet.getRow(grandRowIdx).height = 22;
  currentRow++;

  // Commercial Terms Rows
  const commercialRows: Array<[string, string]> = [
    ['Brand & Origin', quotation.brandOrigin || '"BLUESTREAM"'],
    ['Payment Terms', quotation.paymentTerms || '30 Days'],
    ['Lead time', quotation.leadTime || 'To be discussed'],
    ['Delivery terms', quotation.deliveryTerms || 'To be discussed'],
  ];
  commercialRows.forEach(([label, val]) => {
    const r = currentRow;
    sheet.mergeCells(`A${r}:C${r}`);
    sheet.getCell(`A${r}`).value = label;
    sheet.getCell(`A${r}`).font = { bold: true, size: 10, color: { argb: DARK_TEXT } };
    sheet.getCell(`A${r}`).alignment = { horizontal: 'left', vertical: 'middle' };

    sheet.mergeCells(`D${r}:G${r}`);
    sheet.getCell(`D${r}`).value = val;
    sheet.getCell(`D${r}`).font = { bold: true, size: 10, color: { argb: DARK_TEXT } };
    sheet.getCell(`D${r}`).alignment = { horizontal: 'left', vertical: 'middle' };

    for (let c = 1; c <= 7; c++) sheet.getCell(r, c).border = thinAmberBorder;
    sheet.getRow(r).height = 20;
    currentRow++;
  });

  currentRow += 1;

  // Validity & Payment Notes + Signatory
  const notes = QUOTATION_NOTES_BULLETS.map((n) =>
    `• ${n.replace('{VALIDITY}', String(quotation.validityDays || 15))}`,
  );
  notes.forEach((line) => {
    sheet.mergeCells(`A${currentRow}:G${currentRow}`);
    sheet.getCell(`A${currentRow}`).value = line;
    sheet.getCell(`A${currentRow}`).font = { size: 9.5, color: { argb: DARK_TEXT } };
    currentRow++;
  });

  currentRow += 1;
  const paymentLines = [
    'Payments can be made by Cheque or Bank Transfer.',
    'Cheque Payment Details:',
    `Cheques should be made in favor of "${BLUESTREAM_COMPANY_INFO.chequePayee}"`,
    'A receipt voucher will be provided for the cheque received, including details of the cheque and the amount, via email.',
    'Bank Transfer Details:',
    'If payment is made by bank transfer or ATM deposit, please send the transfer or deposit reference details via email.',
    'Once BS receives the notification of a successful transfer or deposit from the bank, a receipt voucher will be sent via email.',
  ];
  paymentLines.forEach((line) => {
    sheet.mergeCells(`A${currentRow}:G${currentRow}`);
    sheet.getCell(`A${currentRow}`).value = line;
    sheet.getCell(`A${currentRow}`).font = { size: 9.5, color: { argb: DARK_TEXT } };
    currentRow++;
  });

  currentRow += 1;
  const sigLines = [
    'Thanks & Regards,',
    quotation.salesPersonName || 'Vishnu Ravi',
    quotation.salesPersonTitle || 'Senior Sales Engineer',
    quotation.salesPersonPhone || '+971 55 342 1381',
    quotation.salesPersonEmail || 'vishnu@bluestreamme.com',
  ];
  sigLines.forEach((line) => {
    sheet.mergeCells(`A${currentRow}:G${currentRow}`);
    const c = sheet.getCell(`A${currentRow}`);
    c.value = line;
    c.font = { bold: true, size: 10, color: { argb: DARK_TEXT } };
    currentRow++;
  });

  // Sheet 2: Terms & Conditions
  const termsSheet = workbook.addWorksheet('Terms & Conditions', {
    views: [{ showGridLines: true }],
  });
  termsSheet.columns = [{ width: 110 }];

  const tHdr = termsSheet.getCell('A1');
  tHdr.value = 'TERMS & CONDITIONS';
  tHdr.font = { bold: true, size: 12, color: { argb: DARK_TEXT } };
  tHdr.alignment = { horizontal: 'center', vertical: 'middle' };
  tHdr.border = {
    top: { style: 'medium', color: { argb: DARK_TEXT } },
    bottom: { style: 'medium', color: { argb: DARK_TEXT } },
    left: { style: 'medium', color: { argb: DARK_TEXT } },
    right: { style: 'medium', color: { argb: DARK_TEXT } },
  };
  termsSheet.getRow(1).height = 24;

  const customTerms = (quotation.terms || '')
    .split('\n')
    .map((t) => t.trim())
    .filter(Boolean);
  const termsList = customTerms.length > 0 ? customTerms : STANDARD_TERMS_ITEMS;

  let tRow = 2;
  termsList.forEach((t) => {
    const cell = termsSheet.getCell(`A${tRow}`);
    cell.value = `• ${t}`;
    cell.font = { size: 9.5, color: { argb: DARK_TEXT } };
    cell.alignment = { wrapText: true, vertical: 'middle' };
    termsSheet.getRow(tRow).height = Math.max(18, Math.ceil(t.length / 95) * 15);
    tRow++;
  });

  tRow++;
  termsSheet.getCell(`A${tRow}`).value = 'General:';
  termsSheet.getCell(`A${tRow}`).font = { bold: true, size: 10, color: { argb: DARK_TEXT } };
  tRow++;

  STANDARD_GENERAL_TERMS.forEach((g) => {
    const cell = termsSheet.getCell(`A${tRow}`);
    cell.value = `• ${g}`;
    cell.font = { size: 9.5, color: { argb: DARK_TEXT } };
    cell.alignment = { wrapText: true, vertical: 'middle' };
    termsSheet.getRow(tRow).height = Math.max(18, Math.ceil(g.length / 95) * 15);
    tRow++;
  });

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
