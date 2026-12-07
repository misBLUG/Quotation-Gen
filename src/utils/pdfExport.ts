import { jsPDF } from 'jspdf';
import {
  BLUESTREAM_COMPANY_INFO,
  calcQuotationTotals,
  fmtAEDCompact,
  formatFormalDate,
  QUOTATION_NOTES_BULLETS,
  STANDARD_GENERAL_TERMS,
  STANDARD_TERMS_ITEMS,
  type Quotation,
} from '../data/quotations';

interface LoadedImage {
  dataUrl: string;
  width: number;
  height: number;
}

async function loadImageAsDataUrl(url?: string): Promise<LoadedImage | null> {
  if (!url) return null;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
    if (!dataUrl.startsWith('data:image/')) return null;

    const dims = await new Promise<{ width: number; height: number }>(
      (resolve) => {
        const img = new Image();
        img.onload = () =>
          resolve({
            width: img.naturalWidth || 120,
            height: img.naturalHeight || 120,
          });
        img.onerror = () => resolve({ width: 120, height: 120 });
        img.src = dataUrl;
      },
    );
    return { dataUrl, ...dims };
  } catch {
    return null;
  }
}

export async function exportQuotationPDF(quotation: Quotation) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 10;
  const contentWidth = pageWidth - margin * 2; // 190mm

  // Brand Palette from BS-QT-25-26-00061 sample
  const MAROON: [number, number, number] = [128, 16, 20];
  const AMBER_BORDER: [number, number, number] = [184, 120, 12];
  const DARK_TEXT: [number, number, number] = [20, 24, 32];
  const MUTED_TEXT: [number, number, number] = [75, 85, 99];

  // Preload logo + all line images in parallel
  const logoPromise = loadImageAsDataUrl(BLUESTREAM_COMPANY_INFO.logoPath);
  const lineImagesPromises = quotation.lines.map(async (line) => {
    const [img1, img2] = await Promise.all([
      loadImageAsDataUrl(line.image),
      loadImageAsDataUrl(line.secondaryImage),
    ]);
    return [img1, img2] as const;
  });

  const [logoImg, lineImages] = await Promise.all([
    logoPromise,
    Promise.all(lineImagesPromises),
  ]);

  const drawLogoTopRight = (topY = 8) => {
    if (logoImg) {
      const logoW = 52;
      const logoH = logoW * (logoImg.height / logoImg.width);
      doc.addImage(
        logoImg.dataUrl,
        'PNG',
        pageWidth - margin - logoW,
        topY,
        logoW,
        logoH,
      );
    } else {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(...DARK_TEXT);
      doc.text('BLUESTREAM', pageWidth - margin, topY + 5, { align: 'right' });
    }
  };

  // --- PAGE 1 ---
  drawLogoTopRight(9);

  let y = 26;
  doc.setDrawColor(...MAROON);
  doc.setLineWidth(0.45);
  doc.line(margin, y, pageWidth - margin, y);
  y += 6;

  // Header Left: SALES QUOTATION + No.
  doc.setTextColor(...MAROON);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(16);
  doc.text('SALES QUOTATION', margin, y);

  doc.setTextColor(...DARK_TEXT);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`No.${quotation.id}`, margin, y + 6);

  // Header Right: Date, Name, Email, Mob
  const rightColX = margin + 118;
  doc.setFontSize(8.5);
  doc.setTextColor(...DARK_TEXT);
  doc.text(`Date: ${formatFormalDate(quotation.date)}`, rightColX, y - 1);
  doc.text(`Name: ${quotation.attention || '—'}`, rightColX, y + 3.5);
  doc.text(`Email: ${quotation.clientEmail || '—'}`, rightColX, y + 8);
  doc.text(`Mob: ${quotation.clientPhone || '—'}`, rightColX, y + 12.5);

  y += 17;
  doc.setDrawColor(...MAROON);
  doc.setLineWidth(0.45);
  doc.line(margin, y, pageWidth - margin, y);
  y += 4.5;

  // QUOTATION FROM
  doc.setTextColor(...MAROON);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('QUOTATION FROM :', margin, y);
  y += 4.5;

  doc.setTextColor(...DARK_TEXT);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(BLUESTREAM_COMPANY_INFO.name, margin, y);
  y += 4;
  doc.text(BLUESTREAM_COMPANY_INFO.addressLine1, margin, y);
  y += 4;
  doc.text(BLUESTREAM_COMPANY_INFO.addressLine2, margin, y);
  y += 3.5;

  doc.setDrawColor(...MAROON);
  doc.setLineWidth(0.45);
  doc.line(margin, y, pageWidth - margin, y);
  y += 5.5;

  // PROJECT / CLIENT / STATUS
  const metaRows: Array<[string, string]> = [
    ['PROJECT', quotation.project || '—'],
    ['CLIENT', quotation.company || 'Unnamed Customer'],
    ['STATUS', quotation.statusLabel || 'Job in hand'],
  ];
  metaRows.forEach(([label, value]) => {
    doc.setTextColor(...MAROON);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(label, margin, y);

    doc.setTextColor(...DARK_TEXT);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(value, margin + 29, y);
    y += 5.5;
  });

  // SCOPE OF WORK Banner
  const bannerH = 6.5;
  doc.setFillColor(...MAROON);
  doc.rect(margin, y, contentWidth, bannerH, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(
    quotation.scopeOfWork || 'SCOPE OF WORK: SUPPLY OF URBAN STREET FURNITURE',
    margin + contentWidth / 2,
    y + 4.4,
    { align: 'center' },
  );
  y += bannerH;

  // 7-Column Table Geometry (total = 190mm)
  const colW = [9, 14, 15, 84, 17, 25, 26];
  const colX: number[] = [];
  let acc = margin;
  for (const w of colW) {
    colX.push(acc);
    acc += w;
  }

  const drawTableHeader = (topY: number) => {
    const hdrH = 6.5;
    doc.setFillColor(...MAROON);
    doc.rect(margin, topY, contentWidth, hdrH, 'F');
    doc.setDrawColor(...AMBER_BORDER);
    doc.setLineWidth(0.25);

    const labels = [
      'SR',
      'TYPE',
      'ITEM',
      'DESCRIPTION',
      'QTY',
      'UNIT SELLING PRICE',
      'TOTAL (AED)',
    ];
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);

    labels.forEach((lbl, i) => {
      doc.rect(colX[i], topY, colW[i], hdrH, 'S');
      doc.text(lbl, colX[i] + colW[i] / 2, topY + 4.3, {
        align: 'center',
        maxWidth: colW[i] - 2,
      });
    });
    return topY + hdrH;
  };

  y = drawTableHeader(y);

  // Line Item Rows
  quotation.lines.forEach((line, idx) => {
    const [img1, img2] = lineImages[idx] || [null, null];
    const hasImg = Boolean(img1 || img2);

    const titleText = line.name || line.itemLabel || line.sku;
    const descBody =
      line.description && line.description !== line.name ? line.description : '';

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    const titleLines = doc.splitTextToSize(titleText, colW[3] - 4) as string[];

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    const descLines = descBody
      ? (doc.splitTextToSize(descBody, colW[3] - 4) as string[])
      : [];

    // Compute vertical label dimensions so rotated TYPE/ITEM fit cleanly
    doc.setFontSize(7.5);
    const typeRaw = line.type || 'Street Furniture';
    const itemRaw =
      line.sku && line.sku !== line.itemLabel
        ? `${line.itemLabel || line.sku} (${line.sku})`
        : line.itemLabel || line.sku;
    const maxSingleRotW = Math.max(
      doc.getTextWidth(typeRaw),
      doc.getTextWidth(itemRaw),
    );
    const minRotatedH = Math.min(48, Math.max(26, maxSingleRotW + 6));

    const textBlockH = titleLines.length * 4.2 + descLines.length * 3.9 + 5;
    const imgAreaH = hasImg ? 34 : 0;
    const rowH = Math.max(minRotatedH, textBlockH + imgAreaH + 3);

    if (y + rowH > pageHeight - 46) {
      doc.addPage();
      drawLogoTopRight(9);
      y = 24;
      y = drawTableHeader(y);
    }

    // Draw 7 bordered cells
    doc.setDrawColor(...AMBER_BORDER);
    doc.setLineWidth(0.3);
    colW.forEach((w, c) => {
      doc.rect(colX[c], y, w, rowH, 'S');
    });

    const midY = y + rowH / 2 + 1;
    const rowCenterY = y + rowH / 2;

    const drawVerticalUpText = (
      rawText: string,
      colCenterX: number,
      maxColSpanWidth: number,
      fontSize: number,
      color: [number, number, number],
    ) => {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(fontSize);
      doc.setTextColor(...color);
      const maxSpan = Math.max(16, rowH - 5);
      const lines = doc.splitTextToSize(rawText, maxSpan) as string[];
      const lineStep = 3.3;
      const maxLines = Math.max(1, Math.floor((maxColSpanWidth - 2) / lineStep));
      const clipped = lines.slice(0, maxLines);
      clipped.forEach((ln, i) => {
        const tw = doc.getTextWidth(ln);
        const offsetX = (i - (clipped.length - 1) / 2) * lineStep;
        doc.text(ln, colCenterX + offsetX, rowCenterY + tw / 2, {
          angle: 90,
          baseline: 'middle',
        });
      });
    };

    // SR
    doc.setTextColor(...DARK_TEXT);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(String(idx + 1), colX[0] + colW[0] / 2, midY, { align: 'center' });

    // TYPE (rotated Up 90°)
    drawVerticalUpText(typeRaw, colX[1] + colW[1] / 2, colW[1], 7.5, DARK_TEXT);

    // ITEM (rotated Up 90°)
    drawVerticalUpText(itemRaw, colX[2] + colW[2] / 2, colW[2], 7.5, DARK_TEXT);

    // DESCRIPTION (Bold & Underlined Item Heading + Point-Wise Specs + Photos)
    let descY = y + 4.8;
    doc.setTextColor(...DARK_TEXT);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    titleLines.forEach((tLine) => {
      doc.text(tLine, colX[3] + 2, descY);
      const lw = doc.getTextWidth(tLine);
      doc.setDrawColor(...DARK_TEXT);
      doc.setLineWidth(0.25);
      doc.line(colX[3] + 2, descY + 0.7, colX[3] + 2 + lw, descY + 0.7);
      descY += 4.2;
    });

    if (descLines.length > 0) {
      descY += 0.6;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.9);
      doc.text(descLines, colX[3] + 2, descY);
      descY += descLines.length * 3.9;
    }

    if (hasImg) {
      const availH = Math.max(18, y + rowH - descY - 2.5);
      const maxBoxH = Math.min(31, availH);
      const imgs = [img1, img2].filter(Boolean) as LoadedImage[];
      const gap = 4;
      const maxEachW = imgs.length === 2 ? (colW[3] - 14) / 2 : colW[3] - 12;

      // Center image(s) horizontally inside description column
      const scaled = imgs.map((im) => {
        const scale = Math.min(maxEachW / im.width, maxBoxH / im.height);
        return {
          im,
          w: im.width * scale,
          h: im.height * scale,
        };
      });
      const totalImgsW =
        scaled.reduce((s, item) => s + item.w, 0) +
        (scaled.length > 1 ? gap : 0);
      let imgX = colX[3] + (colW[3] - totalImgsW) / 2;

      scaled.forEach(({ im, w, h }) => {
        const imgY = descY + Math.max(1, (maxBoxH - h) / 2);
        doc.addImage(im.dataUrl, 'PNG', imgX, imgY, w, h);
        imgX += w + gap;
      });
    }

    // QTY
    doc.setTextColor(...DARK_TEXT);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(
      `${line.qty} ${line.unit || 'Nos'}`,
      colX[4] + colW[4] / 2,
      midY,
      { align: 'center' },
    );

    // UNIT SELLING PRICE
    doc.text(fmtAEDCompact(line.rate), colX[5] + colW[5] / 2, midY, {
      align: 'center',
    });

    // TOTAL (AED)
    doc.setFont('helvetica', 'bold');
    doc.text(
      fmtAEDCompact(line.qty * line.rate),
      colX[6] + colW[6] / 2,
      midY,
      { align: 'center' },
    );

    y += rowH;
  });

  if (quotation.lines.length === 0) {
    doc.setDrawColor(...AMBER_BORDER);
    doc.rect(margin, y, contentWidth, 12, 'S');
    doc.setTextColor(...MUTED_TEXT);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.5);
    doc.text('No line items added.', margin + contentWidth / 2, y + 7, {
      align: 'center',
    });
    y += 12;
  }

  // Totals & Commercial Terms Block
  const neededBottomH = 44;
  if (y + neededBottomH > pageHeight - 12) {
    doc.addPage();
    drawLogoTopRight(9);
    y = 24;
  }

  const totals = calcQuotationTotals(quotation);
  const leftSummaryW = contentWidth - colW[6]; // cols 0..5

  const drawSummaryRow = (label: string, val: string, boldLabel = true) => {
    const rh = 6;
    doc.setDrawColor(...AMBER_BORDER);
    doc.setLineWidth(0.3);
    doc.rect(margin, y, leftSummaryW, rh, 'S');
    doc.rect(colX[6], y, colW[6], rh, 'S');

    doc.setTextColor(...DARK_TEXT);
    doc.setFont('helvetica', boldLabel ? 'bold' : 'normal');
    doc.setFontSize(8.2);
    if (label) {
      doc.text(label, colX[6] - 2, y + 4.1, { align: 'right' });
    }
    doc.setFont('helvetica', 'bold');
    doc.text(val, colX[6] + colW[6] / 2, y + 4.1, { align: 'center' });
    y += rh;
  };

  drawSummaryRow('', fmtAEDCompact(totals.subtotal));
  if (quotation.discountPct > 0) {
    drawSummaryRow(
      `Discount (${quotation.discountPct}%)`,
      `-${fmtAEDCompact(totals.discountAmt)}`,
    );
  }
  drawSummaryRow(`VAT ${quotation.vatPct}%`, fmtAEDCompact(totals.vatAmt));
  drawSummaryRow('Total Value in AED', fmtAEDCompact(totals.grandTotal));

  // Commercial rows (Brand & Origin, Payment Terms, Lead time, Delivery terms)
  const commLeftW = colW[0] + colW[1] + colW[2]; // 46mm
  const commRightW = contentWidth - commLeftW; // 144mm
  const commercialRows: Array<[string, string]> = [
    ['Brand & Origin', quotation.brandOrigin || '"BLUESTREAM"'],
    ['Payment Terms', quotation.paymentTerms || '30 Days'],
    ['Lead time', quotation.leadTime || 'To be discussed'],
    ['Delivery terms', quotation.deliveryTerms || 'To be discussed'],
  ];

  commercialRows.forEach(([label, value]) => {
    const rh = 6;
    doc.setDrawColor(...AMBER_BORDER);
    doc.setLineWidth(0.3);
    doc.rect(margin, y, commLeftW, rh, 'S');
    doc.rect(margin + commLeftW, y, commRightW, rh, 'S');

    doc.setTextColor(...DARK_TEXT);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.text(label, margin + 2, y + 4.1);
    doc.text(value, margin + commLeftW + 2, y + 4.1);
    y += rh;
  });

  // --- PAGE 2: Notes, Payment Details, Signatory & Terms & Conditions ---
  doc.addPage();
  drawLogoTopRight(9);

  let y2 = 24;
  doc.setTextColor(...DARK_TEXT);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);

  QUOTATION_NOTES_BULLETS.forEach((raw) => {
    const text = `• ${raw.replace('{VALIDITY}', String(quotation.validityDays || 15))}`;
    const lines = doc.splitTextToSize(text, contentWidth) as string[];
    doc.text(lines, margin, y2);
    y2 += lines.length * 4;
  });

  y2 += 4;
  const paymentParagraphs = [
    'Payments can be made by Cheque or Bank Transfer.',
    'Cheque Payment Details:',
    `Cheques should be made in favor of "${BLUESTREAM_COMPANY_INFO.chequePayee}"`,
    'A receipt voucher will be provided for the cheque received, including details of the cheque and the amount, via email.',
    'Bank Transfer Details:',
    'If payment is made by bank transfer or ATM deposit, please send the transfer or deposit reference details via email.',
    'Once BS receives the notification of a successful transfer or deposit from the bank, a receipt voucher will be sent via email.',
  ];
  paymentParagraphs.forEach((p, i) => {
    if (i === 1 || i === 4) y2 += 1.5;
    const lines = doc.splitTextToSize(p, contentWidth) as string[];
    doc.text(lines, margin, y2);
    y2 += lines.length * 3.8 + 1;
  });

  y2 += 4;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  const sigLines = [
    'Thanks & Regards,',
    quotation.salesPersonName || 'Vishnu Ravi',
    quotation.salesPersonTitle || 'Senior Sales Engineer',
    quotation.salesPersonPhone || '+971 55 342 1381',
    quotation.salesPersonEmail || 'vishnu@bluestreamme.com',
  ];
  sigLines.forEach((line) => {
    doc.text(line, margin, y2);
    y2 += 4;
  });

  y2 += 4;
  // TERMS & CONDITIONS boxed header
  doc.setDrawColor(...DARK_TEXT);
  doc.setLineWidth(0.35);
  doc.rect(margin, y2, contentWidth, 6.5, 'S');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('TERMS & CONDITIONS', margin + contentWidth / 2, y2 + 4.4, {
    align: 'center',
  });
  y2 += 10;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  const customTerms = (quotation.terms || '')
    .split('\n')
    .map((t) => t.trim())
    .filter(Boolean);
  const termsItems = customTerms.length > 0 ? customTerms : STANDARD_TERMS_ITEMS;

  termsItems.forEach((item) => {
    const bulletLines = doc.splitTextToSize(`• ${item}`, contentWidth - 2) as string[];
    if (y2 + bulletLines.length * 3.5 > pageHeight - 14) {
      doc.addPage();
      drawLogoTopRight(9);
      y2 = 24;
    }
    doc.text(bulletLines, margin + 1, y2);
    y2 += bulletLines.length * 3.5 + 0.8;
  });

  y2 += 2;
  if (y2 + 18 > pageHeight - 12) {
    doc.addPage();
    drawLogoTopRight(9);
    y2 = 24;
  }
  doc.setFont('helvetica', 'bold');
  doc.text('General:', margin, y2);
  y2 += 4;
  doc.setFont('helvetica', 'normal');
  STANDARD_GENERAL_TERMS.forEach((g) => {
    const gLines = doc.splitTextToSize(`• ${g}`, contentWidth - 2) as string[];
    doc.text(gLines, margin + 1, y2);
    y2 += gLines.length * 3.5 + 0.8;
  });

  const safeId = (quotation.id || 'Bluestream-Quotation').replace(
    /[^A-Za-z0-9_-]/g,
    '_',
  );
  doc.save(`${safeId}.pdf`);
}
