import 'dotenv/config';
import express from 'express';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  buildPriceListExcel,
  buildPriceListPdf,
  getPriceListStore,
  saveUploadedPriceList,
} from './server/priceListService.ts';
import { buildQuotationExcel } from './server/quotationExcelService.ts';
import { normalizeQuotation, type Quotation } from './src/data/quotations.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '12mb' }));

// Always serve runtime-extracted catalog & branding images directly from disk
const catalogImagesDir = path.resolve(
  __dirname,
  'public',
  'assets',
  'catalog-images',
);
const brandingImagesDir = path.resolve(
  __dirname,
  'public',
  'assets',
  'branding',
);
fs.mkdirSync(catalogImagesDir, { recursive: true });
fs.mkdirSync(brandingImagesDir, { recursive: true });
app.use('/assets/catalog-images', express.static(catalogImagesDir));
app.use('/assets/branding', express.static(brandingImagesDir));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 60 * 1024 * 1024 },
});

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Get current active price list
app.get('/api/price-list', async (_req, res) => {
  try {
    const store = await getPriceListStore();
    res.json(store);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to load price list.';
    res.status(500).json({ error: message });
  }
});

// Upload a new price list (.pdf, .xlsx, .csv) whenever prices/items change
app.post('/api/price-list/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'Please select a PDF, Excel, or CSV file.' });
      return;
    }
    const store = await saveUploadedPriceList(
      req.file.buffer,
      req.file.originalname,
    );
    res.json(store);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to process uploaded price list.';
    res.status(400).json({ error: message });
  }
});

// Download entire price list as Excel (.xlsx)
app.get('/api/price-list/export/excel', async (_req, res) => {
  try {
    const store = await getPriceListStore();
    const xlsxBuffer = await buildPriceListExcel(store);
    const fileName = `Bluestream_Price_List_v${store.version}.xlsx`;
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.send(xlsxBuffer);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to export Excel price list.';
    res.status(500).json({ error: message });
  }
});

// Download entire price list as A4 Landscape PDF
app.get('/api/price-list/export/pdf', async (_req, res) => {
  try {
    const store = await getPriceListStore();
    const pdfBuffer = buildPriceListPdf(store);
    const fileName = `Bluestream_Price_List_v${store.version}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.send(pdfBuffer);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to export PDF price list.';
    res.status(500).json({ error: message });
  }
});

// Download a specific Sales Quotation as styled Excel (.xlsx)
app.post('/api/quotation/export/excel', async (req, res) => {
  try {
    const rawQuotation = req.body as Partial<Quotation> | undefined;
    if (!rawQuotation || typeof rawQuotation !== 'object') {
      res.status(400).json({ error: 'Invalid quotation payload.' });
      return;
    }
    const quotation = normalizeQuotation(rawQuotation);
    const xlsxBuffer = await buildQuotationExcel(quotation);
    const safeId = (quotation.id || 'Bluestream_Quotation').replace(/[^A-Za-z0-9_-]/g, '_');
    const fileName = `${safeId}.xlsx`;
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.send(xlsxBuffer);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to export quotation Excel.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/visual-search', async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error:
          'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
      });
      return;
    }

    const { imageBase64, mimeType } = req.body as {
      imageBase64?: string;
      mimeType?: string;
    };

    if (!imageBase64 || typeof imageBase64 !== 'string') {
      res.status(400).json({ error: 'Missing imageBase64 payload.' });
      return;
    }

    const cleanBase64 = imageBase64.includes(',')
      ? imageBase64.split(',')[1]
      : imageBase64;

    const store = await getPriceListStore();
    const catalogSummary = store.items
      .map(
        (p) =>
          `${p.sku} | ${p.category} | ${p.name} | ${p.material || ''} | AED ${p.rate}`,
      )
      .join('\n');

    const prompt = `You are a B2B urban & industrial equipment specialist for Bluestream Trading LLC in Dubai, UAE.
Analyze the uploaded site or product photo and match it against our active catalog SKUs below:

${catalogSummary}

Identify the primary item shown in the image, pick up to 3 closest matching SKUs from the catalog above (ordered best match first), provide 3 concise lowercase keyword tags describing the item, and assign a match confidence score from 0.0 to 20.0 (e.g., 18.0 for a strong match).`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType || 'image/jpeg',
              data: cleanBase64,
            },
          },
          { text: prompt },
        ],
      },
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            identifiedName: {
              type: Type.STRING,
              description: 'Short identified product name, e.g. Timber-Slatted Waste Bin',
            },
            category: {
              type: Type.STRING,
              description: 'Best matching catalog category',
            },
            score: {
              type: Type.NUMBER,
              description: 'Match score on a 0.0 to 20.0 scale',
            },
            tags: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Three concise lowercase descriptive tags',
            },
            matchedSkus: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Matching SKU codes from the catalog ordered best first',
            },
            rationale: {
              type: Type.STRING,
              description: 'Brief one-sentence explanation of why the photo matches',
            },
          },
          required: [
            'identifiedName',
            'category',
            'score',
            'tags',
            'matchedSkus',
            'rationale',
          ],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    const validSkus = Array.isArray(parsed.matchedSkus)
      ? parsed.matchedSkus.filter((sku: string) =>
          store.items.some((p) => p.sku === sku),
        )
      : [];

    res.json({
      identifiedName: parsed.identifiedName || 'Urban Equipment',
      category: parsed.category || 'Outdoor Waste Bins',
      score: typeof parsed.score === 'number' ? parsed.score : 15.0,
      tags: Array.isArray(parsed.tags) ? parsed.tags.slice(0, 4) : [],
      matchedSkus:
        validSkus.length > 0
          ? validSkus
          : store.items[0]
            ? [store.items[0].sku]
            : [],
      rationale: parsed.rationale || '',
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Visual search request failed.';
    res.status(500).json({ error: message });
  }
});

// Load sample catalog image as base64 for one-click visual search testing
app.post('/api/fetch-image-base64', async (req, res) => {
  try {
    const { url } = req.body as { url?: string };
    if (!url) {
      res.status(400).json({ error: 'Invalid sample image URL.' });
      return;
    }

    if (url.startsWith('/assets/catalog-images/')) {
      const safeName = path.basename(url);
      const localPath = path.join(catalogImagesDir, safeName);
      if (!fs.existsSync(localPath)) {
        res.status(404).json({ error: 'Sample image not found.' });
        return;
      }
      const buf = fs.readFileSync(localPath);
      res.json({
        mimeType: 'image/png',
        imageBase64: buf.toString('base64'),
      });
      return;
    }

    if (!url.startsWith('https://lh3.googleusercontent.com/')) {
      res.status(400).json({ error: 'Invalid sample image URL.' });
      return;
    }
    const upstream = await fetch(url);
    if (!upstream.ok) {
      res.status(502).json({ error: 'Unable to fetch sample image.' });
      return;
    }
    const contentType = upstream.headers.get('content-type') || 'image/jpeg';
    const buf = Buffer.from(await upstream.arrayBuffer());
    res.json({
      mimeType: contentType,
      imageBase64: buf.toString('base64'),
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to load sample image.';
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  // Warm up seed price list store on boot
  getPriceListStore().catch((err) => {
    console.error('Failed to initialize price list store:', err);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Bluestream server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
