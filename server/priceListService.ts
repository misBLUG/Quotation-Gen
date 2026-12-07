import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import ExcelJS from 'exceljs';
import { jsPDF } from 'jspdf';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import type { Product } from '../src/data/catalog.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'price-list-store.json');
const IMAGES_DIR = path.resolve(process.cwd(), 'public', 'assets', 'catalog-images');
const SEED_PDF_PATH = path.resolve(
  process.cwd(),
  'public',
  'assets',
  'aistudio',
  'Price_List_2026_b7325d20.pdf',
);

export interface PriceListStore {
  version: number;
  updatedAt: string;
  sourceFileName: string;
  itemCount: number;
  items: Product[];
}

interface RawParsedRow {
  itemNo: number;
  sku?: string;
  name?: string;
  category?: string;
  size: string;
  capacity: string;
  material: string;
  rate: number;
  moq: number;
  unit?: string;
  image?: string;
}

// --- Pure Node PNG encoder (RGB / RGBA / Grayscale -> PNG Buffer) ---
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  const combined = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(combined), 0);
  return Buffer.concat([len, combined, crcBuf]);
}

function encodeRawImageToPng(
  width: number,
  height: number,
  kind: number,
  rawData: Uint8Array | Uint8ClampedArray,
): Buffer | null {
  if (!width || !height || !rawData || rawData.length === 0) return null;

  // pdfjs ImageKind: 1 = GRAYSCALE_1BPP, 2 = RGB_24BPP, 3 = RGBA_32BPP
  const stride = width * 4;
  const rawScanlines = Buffer.alloc((stride + 1) * height);

  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    rawScanlines[rowStart] = 0; // filter type 0 (None)
    for (let x = 0; x < width; x++) {
      const dst = rowStart + 1 + x * 4;
      if (kind === 3) {
        const src = (y * width + x) * 4;
        rawScanlines[dst] = rawData[src] ?? 255;
        rawScanlines[dst + 1] = rawData[src + 1] ?? 255;
        rawScanlines[dst + 2] = rawData[src + 2] ?? 255;
        rawScanlines[dst + 3] = rawData[src + 3] ?? 255;
      } else if (kind === 2) {
        const src = (y * width + x) * 3;
        rawScanlines[dst] = rawData[src] ?? 255;
        rawScanlines[dst + 1] = rawData[src + 1] ?? 255;
        rawScanlines[dst + 2] = rawData[src + 2] ?? 255;
        rawScanlines[dst + 3] = 255;
      } else {
        // 1BPP grayscale fallback
        const bitIdx = y * width + x;
        const byteVal = rawData[bitIdx >> 3] ?? 0;
        const bit = (byteVal >> (7 - (bitIdx & 7))) & 1;
        const v = bit ? 255 : 0;
        rawScanlines[dst] = v;
        rawScanlines[dst + 1] = v;
        rawScanlines[dst + 2] = v;
        rawScanlines[dst + 3] = 255;
      }
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(rawScanlines, { level: 6 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

// --- Category & Unique Code Classification ---
function classifyItem(row: RawParsedRow): {
  category: string;
  prefix: string;
  shortTitle: string;
} {
  if (row.category && row.category.trim()) {
    const cat = row.category.trim();
    const prefixMap: Record<string, string> = {
      'Outdoor Waste Bins': 'BIN',
      'Indoor & Recycle Bins': 'IND',
      'Park Benches': 'BNC',
      'Picnic Tables': 'TBL',
      'Ashtray Columns': 'ASH',
      'HDPE Wheeled Bins': 'HDP',
      'Bike Racks & Stations': 'BIK',
      'Bollards & Barriers': 'BLD',
      'Planters & Tree Grates': 'PLT',
      'Pet Park Equipment': 'PET',
    };
    return {
      category: cat,
      prefix: prefixMap[cat] || 'PRD',
      shortTitle: row.name?.trim() || cat,
    };
  }

  const mat = row.material.toLowerCase();
  const cap = row.capacity.toLowerCase();
  const sz = row.size.toLowerCase();
  const no = row.itemNo;

  if (mat.includes('indoor recycle bin')) {
    return {
      category: 'Indoor & Recycle Bins',
      prefix: 'IND',
      shortTitle: 'Indoor Recycling Station',
    };
  }
  if (mat.includes('hdpe')) {
    return {
      category: 'HDPE Wheeled Bins',
      prefix: 'HDP',
      shortTitle: 'HDPE Waste Container',
    };
  }
  if (
    mat.includes('corten steel') ||
    (no >= 334 && no <= 335) ||
    (sz.includes('hole') && mat.includes('laser cut')) ||
    (no >= 353 && no <= 355)
  ) {
    const isGrate = sz.includes('hole') || mat.includes('laser cut');
    return {
      category: 'Planters & Tree Grates',
      prefix: isGrate ? 'GRT' : 'PLT',
      shortTitle: isGrate ? 'Laser-Cut Tree Grate' : 'Architectural Planter',
    };
  }
  if ((no >= 336 && no <= 339) || (mat.includes('wall thickness') && sz.includes('1000'))) {
    return {
      category: 'Bollards & Barriers',
      prefix: 'BLD',
      shortTitle: 'Stainless Steel Bollard',
    };
  }
  if (no === 356 || sz === 'l:2900mm') {
    return {
      category: 'Bollards & Barriers',
      prefix: 'BAR',
      shortTitle: 'Pedestrian Steel Barrier',
    };
  }
  if (
    (no >= 340 && no <= 352) ||
    (no >= 375 && no <= 380) ||
    mat.includes('5.0mm') ||
    mat.includes('tube') && !mat.includes('seat') && !mat.includes('top:') && !mat.includes('liner:') && !mat.includes('galvanized steel sheet')
  ) {
    return {
      category: 'Bike Racks & Stations',
      prefix: 'BIK',
      shortTitle: 'Cycle Rack & Parking Stand',
    };
  }
  if (no >= 357 && no <= 372) {
    const isBench = mat.includes('seat');
    return {
      category: 'Pet Park Equipment',
      prefix: 'PET',
      shortTitle: isBench ? 'Pet Park Bench' : 'Pet Park Agility Unit',
    };
  }
  if (mat.includes('top:') || (cap.includes('thermo') && !mat.includes('seat') && !mat.includes('body:'))) {
    return {
      category: 'Picnic Tables',
      prefix: 'TBL',
      shortTitle: 'Outdoor Picnic Table Set',
    };
  }
  if (mat.includes('seat') || mat.includes('plastic wood slats') || mat.includes('backrest')) {
    return {
      category: 'Park Benches',
      prefix: 'BNC',
      shortTitle: 'Architectural Park Bench',
    };
  }
  if (no >= 166 && no <= 191) {
    return {
      category: 'Ashtray Columns',
      prefix: 'ASH',
      shortTitle: 'Standing Ashtray Column',
    };
  }
  if (
    mat.includes('liner: plastic') ||
    (no >= 84 && no <= 165)
  ) {
    return {
      category: 'Indoor & Recycle Bins',
      prefix: 'IND',
      shortTitle: 'Indoor Commercial Bin',
    };
  }

  return {
    category: 'Outdoor Waste Bins',
    prefix: 'BIN',
    shortTitle:
      mat.includes('wpc') || mat.includes('plastic wood')
        ? 'Timber-Slatted Waste Bin'
        : 'Steel Waste & Recycling Bin',
  };
}

function normalizeAndCodeItems(
  rows: RawParsedRow[],
): Product[] {
  const usedCodes = new Set<string>();

  return rows
    .filter((r) => r.rate > 0 || r.size || r.material)
    .map((row, idx) => {
      const itemNo = row.itemNo || idx + 1;
      const { category, prefix, shortTitle } = classifyItem(row);

      let candidateCode = row.sku?.trim().toUpperCase() || '';
      if (!candidateCode) {
        candidateCode = `BS-${prefix}-${String(itemNo).padStart(3, '0')}`;
      }

      let uniqueCode = candidateCode;
      let suffix = 2;
      while (usedCodes.has(uniqueCode)) {
        uniqueCode = `${candidateCode}-${suffix}`;
        suffix++;
      }
      usedCodes.add(uniqueCode);

      const cleanSize = row.size.replace(/\s+/g, ' ').trim();
      const cleanCap = row.capacity.replace(/\s+/g, ' ').trim();
      const cleanMat = row.material.replace(/\s+/g, ' ').trim();

      const capDisplay =
        cleanCap && !cleanCap.toLowerCase().includes('coating')
          ? ` ${cleanCap}`
          : '';
      const name =
        row.name?.trim() ||
        `${shortTitle}${capDisplay}${cleanSize ? ` (${cleanSize.split('·')[0].trim()})` : ''}`;

      const descParts = [
        cleanMat,
        cleanSize ? `Size: ${cleanSize}` : '',
        cleanCap ? `Spec: ${cleanCap}` : '',
        row.moq ? `MOQ: ${row.moq} pcs` : '',
      ].filter(Boolean);

      return {
        sku: uniqueCode,
        itemNo,
        name,
        description: descParts.join(' · ') || category,
        category,
        unit: row.unit?.trim() || 'PCS',
        rate: row.rate,
        moq: row.moq || 1,
        size: cleanSize,
        capacity: cleanCap,
        material: cleanMat,
        image: row.image || '',
      };
    });
}

// --- PDF Table + Embedded Image Extractor ---
export async function parsePdfPriceList(
  buffer: Buffer,
  uploadTag: string,
): Promise<Product[]> {
  fs.mkdirSync(IMAGES_DIR, { recursive: true });

  const doc = await pdfjs.getDocument({
    data: new Uint8Array(buffer),
    verbosity: 0,
  }).promise;

  const allRows: RawParsedRow[] = [];
  const mul = (m1: number[], m2: number[]) => [
    m1[0] * m2[0] + m1[2] * m2[1],
    m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3],
    m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
    m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
  ];

  for (let pageNum = 1; pageNum <= doc.numPages; pageNum++) {
    const page = await doc.getPage(pageNum);
    const textContent = await page.getTextContent();

    interface TextCell {
      str: string;
      x: number;
      y: number;
    }

    const items: TextCell[] = [];
    for (const raw of textContent.items) {
      if ('str' in raw && raw.str.trim().length > 0) {
        items.push({
          str: raw.str.trim(),
          x: raw.transform[4],
          y: raw.transform[5],
        });
      }
    }

    // Find column boundaries dynamically from header row if present, else fallback to standard Bluestream layout
    const headerY = items.find((i) => i.str === 'No.')?.y ?? 717;

    // Identify all row anchor numbers in the "No." column (x < 52, y < headerY - 15)
    const anchors = items
      .filter(
        (i) =>
          i.x < 52 &&
          i.y < headerY - 12 &&
          /^\d{1,4}$/.test(i.str),
      )
      .sort((a, b) => b.y - a.y); // top-to-bottom (descending PDF y)

    if (anchors.length === 0) continue;

    // Compute vertical boundaries [yTop, yBottom] for each row
    const rowBands = anchors.map((anchor, idx) => {
      const prevY = idx === 0 ? headerY - 10 : anchors[idx - 1].y;
      const nextY = idx === anchors.length - 1 ? 15 : anchors[idx + 1].y;
      const yTop = idx === 0 ? Math.min(headerY - 10, anchor.y + 32) : (prevY + anchor.y) / 2;
      const yBottom =
        idx === anchors.length - 1
          ? Math.max(15, anchor.y - 34)
          : (anchor.y + nextY) / 2;
      return {
        itemNo: parseInt(anchor.str, 10),
        anchorY: anchor.y,
        yTop,
        yBottom,
      };
    });

    // Extract embedded images on this page
    const ops = await page.getOperatorList();
    const stack: number[][] = [];
    let ctm = [1, 0, 0, 1, 0, 0];
    interface PageImg {
      objName: string;
      yCenter: number;
      x: number;
      w: number;
      h: number;
    }
    const pageImgs: PageImg[] = [];

    for (let i = 0; i < ops.fnArray.length; i++) {
      const fn = ops.fnArray[i];
      const args = ops.argsArray[i];
      if (fn === pdfjs.OPS.save) {
        stack.push([...ctm]);
      } else if (fn === pdfjs.OPS.restore) {
        ctm = stack.pop() || [1, 0, 0, 1, 0, 0];
      } else if (fn === pdfjs.OPS.transform) {
        ctm = mul(ctm, args as number[]);
      } else if (fn === pdfjs.OPS.paintImageXObject) {
        const objName = String(args[0]);
        const h = Math.abs(ctm[3]);
        const w = Math.abs(ctm[0]);
        if (w >= 14 && h >= 14 && ctm[4] >= 35 && ctm[4] <= 130) {
          pageImgs.push({
            objName,
            yCenter: ctm[5] + ctm[3] / 2,
            x: ctm[4],
            w,
            h,
          });
        }
      }
    }

    // Match each row band to text cells and at most one primary photo
    for (const band of rowBands) {
      const bandTexts = items
        .filter((t) => t.y <= band.yTop && t.y > band.yBottom)
        .sort((a, b) => b.y - a.y || a.x - b.x);

      const sizeParts: string[] = [];
      const capParts: string[] = [];
      const matParts: string[] = [];
      let rateText = '';
      let moqText = '';

      for (const t of bandTexts) {
        if (t.x < 52) continue; // No.
        if (t.x < 120) continue; // Photo column
        if (t.x < 240) {
          sizeParts.push(t.str);
        } else if (
          t.x < 276 ||
          (t.x < 286 &&
            (/^\d+(\.\d+)?\s*l/i.test(t.str) ||
              /^(thermop|powder|outdoor|or|coating)/i.test(t.str)))
        ) {
          capParts.push(t.str);
        } else if (t.x < 450) {
          matParts.push(t.str);
        } else if (t.x < 538) {
          if (!rateText) rateText = t.str;
          else rateText += ' ' + t.str;
        } else {
          if (!moqText) moqText = t.str;
        }
      }

      const cleanWrap = (s: string) =>
        s
          .replace(/\bThermop\s+lastic\b/gi, (m) =>
            m[0] === 'T' ? 'Thermoplastic' : 'thermoplastic',
          )
          .replace(/\bthermopl\s+astic\b/gi, 'thermoplastic')
          .replace(/\s+/g, ' ')
          .trim();

      const rateNum = parseFloat(rateText.replace(/[^0-9.]/g, '')) || 0;
      const moqNum = parseInt(moqText.replace(/[^0-9]/g, ''), 10) || 1;
      const sizeStr = cleanWrap(sizeParts.join(' '));
      const capStr = cleanWrap(capParts.join(' '));
      const matStr = cleanWrap(matParts.join(' '));

      // Skip blank separator rows (e.g. No. 201 and 373)
      if (rateNum === 0 && !sizeStr && !matStr) {
        continue;
      }

      // Find best matching image strictly inside this band
      const candidateImgs = pageImgs
        .filter(
          (im) => im.yCenter <= band.yTop + 4 && im.yCenter > band.yBottom - 4,
        )
        .sort(
          (a, b) =>
            Math.abs(a.yCenter - band.anchorY) -
            Math.abs(b.yCenter - band.anchorY),
        );

      let imageUrl = '';
      if (candidateImgs.length > 0) {
        const chosen = candidateImgs[0];
        try {
          const obj = await new Promise<{
            width: number;
            height: number;
            kind: number;
            data: Uint8Array | Uint8ClampedArray;
          } | null>((resolve) => {
            page.objs.get(chosen.objName, (res: unknown) =>
              resolve(
                res as {
                  width: number;
                  height: number;
                  kind: number;
                  data: Uint8Array | Uint8ClampedArray;
                } | null,
              ),
            );
          });

          if (obj && obj.width >= 20 && obj.height >= 20 && obj.data) {
            const pngBuf = encodeRawImageToPng(
              obj.width,
              obj.height,
              obj.kind ?? 2,
              obj.data,
            );
            if (pngBuf) {
              const fileName = `${uploadTag}_item_${band.itemNo}.png`;
              fs.writeFileSync(path.join(IMAGES_DIR, fileName), pngBuf);
              imageUrl = `/assets/catalog-images/${fileName}`;
            }
          }
        } catch {
          // Non-fatal: item falls back to clean CSS/SVG product card
        }
      }

      allRows.push({
        itemNo: band.itemNo,
        size: sizeStr,
        capacity: capStr,
        material: matStr,
        rate: rateNum,
        moq: moqNum,
        image: imageUrl,
      });
    }
  }

  return normalizeAndCodeItems(allRows);
}

// --- Excel (.xlsx) & CSV Price List Parser ---
export async function parseSpreadsheetPriceList(
  buffer: Buffer,
  fileName: string,
): Promise<Product[]> {
  const lower = fileName.toLowerCase();
  const rows: RawParsedRow[] = [];

  if (lower.endsWith('.csv')) {
    const text = buffer.toString('utf8');
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) return [];

    const parseCsvLine = (line: string): string[] => {
      const out: string[] = [];
      let cur = '';
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
          if (inQuotes && line[i + 1] === '"') {
            cur += '"';
            i++;
          } else {
            inQuotes = !inQuotes;
          }
        } else if (ch === ',' && !inQuotes) {
          out.push(cur.trim());
          cur = '';
        } else {
          cur += ch;
        }
      }
      out.push(cur.trim());
      return out;
    };

    const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
    const idxOf = (patterns: string[]) =>
      headers.findIndex((h) => patterns.some((p) => h.includes(p)));

    const cNo = idxOf(['no.', 'no', 'item no', '#']);
    const cCode = idxOf(['code', 'sku']);
    const cName = idxOf(['name', 'product', 'title']);
    const cCat = idxOf(['category']);
    const cSize = idxOf(['size', 'dimension']);
    const cCap = idxOf(['capacity', 'finish', 'spec']);
    const cMat = idxOf(['material', 'description']);
    const cPrice = idxOf(['price', 'rate', 'aed']);
    const cMoq = idxOf(['moq']);
    const cUnit = idxOf(['unit']);

    for (let r = 1; r < lines.length; r++) {
      const cols = parseCsvLine(lines[r]);
      const rate = parseFloat((cols[cPrice] || '').replace(/[^0-9.]/g, '')) || 0;
      const size = cSize >= 0 ? cols[cSize] || '' : '';
      const material = cMat >= 0 ? cols[cMat] || '' : '';
      if (rate === 0 && !size && !material) continue;

      rows.push({
        itemNo:
          cNo >= 0 ? parseInt(cols[cNo] || '', 10) || rows.length + 1 : rows.length + 1,
        sku: cCode >= 0 ? cols[cCode] : undefined,
        name: cName >= 0 ? cols[cName] : undefined,
        category: cCat >= 0 ? cols[cCat] : undefined,
        size,
        capacity: cCap >= 0 ? cols[cCap] || '' : '',
        material,
        rate,
        moq: cMoq >= 0 ? parseInt(cols[cMoq] || '', 10) || 1 : 1,
        unit: cUnit >= 0 ? cols[cUnit] || 'PCS' : 'PCS',
      });
    }
    return normalizeAndCodeItems(rows);
  }

  // Excel (.xlsx)
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as unknown as ArrayBuffer);
  const sheet = workbook.worksheets[0];
  if (!sheet) return [];

  let headerRowNum = 1;
  let colMap: Record<string, number> = {};

  sheet.eachRow((row, rowNumber) => {
    if (Object.keys(colMap).length > 0) return;
    const vals: string[] = [];
    row.eachCell((cell, colNumber) => {
      vals[colNumber] = String(cell.value ?? '').trim().toLowerCase();
    });
    const joined = vals.join(' ');
    if (
      joined.includes('price') ||
      joined.includes('material') ||
      joined.includes('size') ||
      joined.includes('sku') ||
      joined.includes('code')
    ) {
      headerRowNum = rowNumber;
      vals.forEach((h, colIdx) => {
        if (!h) return;
        if (h === 'no' || h === 'no.' || h.includes('item no')) colMap.no = colIdx;
        else if (h.includes('code') || h.includes('sku')) colMap.sku = colIdx;
        else if (h.includes('name') || h.includes('product')) colMap.name = colIdx;
        else if (h.includes('category')) colMap.category = colIdx;
        else if (h.includes('size') || h.includes('dimension')) colMap.size = colIdx;
        else if (h.includes('capacity') || h.includes('finish') || h.includes('spec')) colMap.capacity = colIdx;
        else if (h.includes('material') || h.includes('description')) colMap.material = colIdx;
        else if (h.includes('price') || h.includes('rate') || h.includes('aed')) colMap.price = colIdx;
        else if (h.includes('moq')) colMap.moq = colIdx;
        else if (h === 'unit') colMap.unit = colIdx;
      });
    }
  });

  const cellText = (row: ExcelJS.Row, colIdx?: number): string => {
    if (!colIdx) return '';
    const val = row.getCell(colIdx).value;
    if (val && typeof val === 'object' && 'result' in val) {
      return String(val.result ?? '').trim();
    }
    if (val && typeof val === 'object' && 'richText' in val) {
      return (val.richText as Array<{ text: string }>)
        .map((r) => r.text)
        .join('')
        .trim();
    }
    return String(val ?? '').trim();
  };

  sheet.eachRow((row, rowNumber) => {
    if (rowNumber <= headerRowNum) return;
    const size = cellText(row, colMap.size);
    const material = cellText(row, colMap.material);
    const priceRaw = cellText(row, colMap.price);
    const rate = parseFloat(priceRaw.replace(/[^0-9.]/g, '')) || 0;
    if (rate === 0 && !size && !material) return;

    const noVal = parseInt(cellText(row, colMap.no), 10);
    const moqVal = parseInt(cellText(row, colMap.moq), 10);

    rows.push({
      itemNo: Number.isFinite(noVal) ? noVal : rows.length + 1,
      sku: cellText(row, colMap.sku) || undefined,
      name: cellText(row, colMap.name) || undefined,
      category: cellText(row, colMap.category) || undefined,
      size,
      capacity: cellText(row, colMap.capacity),
      material,
      rate,
      moq: Number.isFinite(moqVal) && moqVal > 0 ? moqVal : 1,
      unit: cellText(row, colMap.unit) || 'PCS',
    });
  });

  return normalizeAndCodeItems(rows);
}

// --- Persistent Store Load / Save ---
export async function getPriceListStore(): Promise<PriceListStore> {
  if (fs.existsSync(STORE_PATH)) {
    try {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as PriceListStore;
      if (Array.isArray(parsed.items) && parsed.items.length > 0) {
        return parsed;
      }
    } catch {
      // Re-seed if corrupted
    }
  }

  // First boot: extract from attached Price_List_2026_b7325d20.pdf
  if (fs.existsSync(SEED_PDF_PATH)) {
    const buf = fs.readFileSync(SEED_PDF_PATH);
    const items = await parsePdfPriceList(buf, 'v1_seed');
    const store: PriceListStore = {
      version: 1,
      updatedAt: new Date().toISOString(),
      sourceFileName: 'Price_List_2026_b7325d20.pdf',
      itemCount: items.length,
      items,
    };
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2));
    return store;
  }

  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    sourceFileName: 'Default Catalog',
    itemCount: 0,
    items: [],
  };
}

export async function saveUploadedPriceList(
  buffer: Buffer,
  originalFileName: string,
): Promise<PriceListStore> {
  const current = await getPriceListStore();
  const nextVersion = (current.version || 0) + 1;
  const uploadTag = `v${nextVersion}_${Date.now()}`;

  const lower = originalFileName.toLowerCase();
  let parsedItems: Product[] = [];

  if (lower.endsWith('.pdf')) {
    parsedItems = await parsePdfPriceList(buffer, uploadTag);
  } else if (
    lower.endsWith('.xlsx') ||
    lower.endsWith('.xls') ||
    lower.endsWith('.csv')
  ) {
    parsedItems = await parseSpreadsheetPriceList(buffer, originalFileName);
  } else {
    throw new Error(
      'Unsupported file format. Please upload a .pdf, .xlsx, or .csv price list.',
    );
  }

  if (parsedItems.length === 0) {
    throw new Error(
      'No valid product rows were detected in the uploaded file. Check column headers and pricing values.',
    );
  }

  // Preserve matching photos by itemNo if spreadsheet upload has no embedded images
  const existingByNo = new Map<number, string>();
  for (const item of current.items) {
    if (item.itemNo && item.image) {
      existingByNo.set(item.itemNo, item.image);
    }
  }
  const finalItems = parsedItems.map((item) => ({
    ...item,
    image:
      item.image ||
      (item.itemNo ? existingByNo.get(item.itemNo) || '' : ''),
  }));

  const updated: PriceListStore = {
    version: nextVersion,
    updatedAt: new Date().toISOString(),
    sourceFileName: originalFileName,
    itemCount: finalItems.length,
    items: finalItems,
  };

  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(STORE_PATH, JSON.stringify(updated, null, 2));
  return updated;
}

// --- Export Full Price List as Excel (.xlsx) ---
export async function buildPriceListExcel(
  store: PriceListStore,
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Bluestream Trading LLC';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Bluestream Price List', {
    views: [{ state: 'frozen', ySplit: 4 }],
  });

  // Title Banner
  sheet.mergeCells('A1:J1');
  const titleCell = sheet.getCell('A1');
  titleCell.value = 'BLUESTREAM TRADING LLC — OFFICIAL PRODUCT PRICE LIST (AED)';
  titleCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF0B132B' },
  };
  titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  sheet.getRow(1).height = 28;

  sheet.mergeCells('A2:J2');
  const metaCell = sheet.getCell('A2');
  metaCell.value = `Source: ${store.sourceFileName}  |  Total Items: ${store.items.length}  |  Updated: ${store.updatedAt.slice(0, 10)}  |  TRN: 100482910000003`;
  metaCell.font = { name: 'Calibri', size: 10, color: { argb: 'FF45464D' } };
  metaCell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFEFF4FF' },
  };
  metaCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  sheet.getRow(2).height = 20;

  sheet.getRow(3).height = 8;

  const headers = [
    'Unique Code',
    'No.',
    'Category',
    'Product Name',
    'Size (mm)',
    'Capacity / Finish',
    'Material & Specification',
    'Unit',
    'Unit Selling Price (AED)',
    'MOQ (pcs)',
  ];

  const headerRow = sheet.getRow(4);
  headerRow.values = headers;
  headerRow.height = 24;
  headerRow.eachCell((cell) => {
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF006398' },
    };
    cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFC6C6CE' } },
      bottom: { style: 'thin', color: { argb: 'FF0B132B' } },
      left: { style: 'thin', color: { argb: 'FFC6C6CE' } },
      right: { style: 'thin', color: { argb: 'FFC6C6CE' } },
    };
  });

  sheet.columns = [
    { width: 15 },
    { width: 7 },
    { width: 22 },
    { width: 34 },
    { width: 28 },
    { width: 20 },
    { width: 44 },
    { width: 8 },
    { width: 22 },
    { width: 12 },
  ];

  store.items.forEach((item, idx) => {
    const r = sheet.addRow([
      item.sku,
      item.itemNo ?? idx + 1,
      item.category,
      item.name,
      item.size || '—',
      item.capacity || '—',
      item.material || item.description,
      item.unit || 'PCS',
      item.rate,
      item.moq ?? 1,
    ]);

    r.height = 22;
    r.eachCell((cell, colNum) => {
      cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF0D1C2E' } };
      if (idx % 2 === 1) {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFF8F9FF' },
        };
      }
      if (colNum === 1) {
        cell.font = { name: 'Consolas', size: 10, bold: true, color: { argb: 'FF006398' } };
      }
      if (colNum === 2 || colNum === 10) {
        cell.alignment = { vertical: 'middle', horizontal: 'right' };
      } else if (colNum === 9) {
        cell.numFmt = '#,##0.00';
        cell.font = { name: 'Consolas', size: 10, bold: true, color: { argb: 'FF0B132B' } };
        cell.alignment = { vertical: 'middle', horizontal: 'right' };
      } else {
        cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
      }
      cell.border = {
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      };
    });
  });

  sheet.autoFilter = {
    from: { row: 4, column: 1 },
    to: { row: 4 + store.items.length, column: 10 },
  };

  const out = await workbook.xlsx.writeBuffer();
  return Buffer.from(out);
}

// --- Export Full Price List as Landscape A4 PDF ---
export function buildPriceListPdf(store: PriceListStore): Buffer {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = 297;
  const pageHeight = 210;
  const margin = 12;
  const contentWidth = pageWidth - margin * 2; // 273 mm

  const drawPageHeader = (pageNum: number) => {
    doc.setFillColor(11, 19, 43);
    doc.rect(margin, 10, contentWidth, 14, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('BLUESTREAM TRADING LLC — MASTER PRICE LIST (AED)', margin + 4, 16.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(219, 225, 255);
    doc.text(
      `${store.items.length} Items  |  Source: ${store.sourceFileName}  |  Updated: ${store.updatedAt.slice(0, 10)}`,
      margin + 4,
      21.5,
    );
    doc.text(`Page ${pageNum}`, pageWidth - margin - 4, 18.5, { align: 'right' });

    // Table column headers
    const topY = 27;
    doc.setFillColor(0, 99, 152);
    doc.rect(margin, topY, contentWidth, 7.5, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text('CODE', margin + 2, topY + 5);
    doc.text('NO.', margin + 27, topY + 5, { align: 'right' });
    doc.text('CATEGORY', margin + 30, topY + 5);
    doc.text('SIZE (MM)', margin + 68, topY + 5);
    doc.text('CAPACITY / SPEC', margin + 122, topY + 5);
    doc.text('MATERIAL', margin + 158, topY + 5);
    doc.text('PRICE (AED)', margin + 252, topY + 5, { align: 'right' });
    doc.text('MOQ', margin + 270, topY + 5, { align: 'right' });

    return topY + 7.5;
  };

  let pageNum = 1;
  let y = drawPageHeader(pageNum);

  store.items.forEach((item, idx) => {
    doc.setFontSize(7.2);
    const sizeLines = doc.splitTextToSize(item.size || '—', 51) as string[];
    const capLines = doc.splitTextToSize(item.capacity || '—', 33) as string[];
    const matLines = doc.splitTextToSize(
      item.material || item.description || '—',
      74,
    ) as string[];
    const catLines = doc.splitTextToSize(item.category, 36) as string[];

    const maxLines = Math.max(
      1,
      sizeLines.length,
      capLines.length,
      matLines.length,
      catLines.length,
    );
    const rowH = Math.max(6.5, maxLines * 3.4 + 2.5);

    if (y + rowH > pageHeight - 10) {
      doc.addPage();
      pageNum++;
      y = drawPageHeader(pageNum);
    }

    if (idx % 2 === 1) {
      doc.setFillColor(248, 249, 255);
      doc.rect(margin, y, contentWidth, rowH, 'F');
    }

    const textY = y + 4.3;
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 99, 152);
    doc.text(item.sku, margin + 2, textY);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(69, 70, 77);
    doc.text(String(item.itemNo ?? idx + 1), margin + 27, textY, { align: 'right' });

    doc.setTextColor(13, 28, 46);
    doc.text(catLines, margin + 30, textY);
    doc.text(sizeLines, margin + 68, textY);
    doc.text(capLines, margin + 122, textY);
    doc.text(matLines, margin + 158, textY);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(11, 19, 43);
    doc.text(
      item.rate.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }),
      margin + 252,
      textY,
      { align: 'right' },
    );

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(69, 70, 77);
    doc.text(String(item.moq ?? 1), margin + 270, textY, { align: 'right' });

    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.15);
    doc.line(margin, y + rowH, margin + contentWidth, y + rowH);
    y += rowH;
  });

  const arrBuf = doc.output('arraybuffer');
  return Buffer.from(arrBuf);
}
