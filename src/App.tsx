import { useEffect, useState } from 'react';
import { AppHeader, type ScreenId } from './components/AppHeader';
import { CatalogScreen } from './components/CatalogScreen';
import { PriceListUploadModal } from './components/PriceListUploadModal';
import { QuotationBuilderScreen } from './components/QuotationBuilderScreen';
import { QuotationsListScreen } from './components/QuotationsListScreen';
import { VisualSearchModal } from './components/VisualSearchModal';
import type { PriceListMeta, Product } from './data/catalog';
import {
  addDaysIsoDate,
  DEFAULT_PAYMENT_TERMS,
  formatPointWiseSpecs,
  getTodayIsoDate,
  nextQuotationId,
  normalizeQuotation,
  SEED_QUOTATIONS,
  STANDARD_TERMS_ITEMS,
  type Quotation,
} from './data/quotations';
import { exportQuotationExcel } from './utils/excelExport';
import { exportQuotationPDF } from './utils/pdfExport';

const STORAGE_KEY = 'bluestream_quotations_v4';

function loadQuotations(): Quotation[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Quotation>[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map(normalizeQuotation);
      }
    }
  } catch {
    // Fallback to seeded data
  }
  return SEED_QUOTATIONS;
}

export default function App() {
  const [activeScreen, setActiveScreen] = useState<ScreenId>('catalog');
  const [products, setProducts] = useState<Product[]>([]);
  const [priceListMeta, setPriceListMeta] = useState<PriceListMeta>({
    version: 1,
    updatedAt: new Date().toISOString(),
    sourceFileName: 'Price_List_2026_b7325d20.pdf',
    itemCount: 0,
  });
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(true);
  const [quotations, setQuotations] = useState<Quotation[]>(loadQuotations);
  const [activeId, setActiveId] = useState<string>(
    () => quotations[0]?.id ?? 'BS-QT-25-26-00',
  );
  const [isVisualSearchOpen, setIsVisualSearchOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function fetchCatalog() {
      try {
        const res = await fetch('/api/price-list');
        if (!res.ok) throw new Error('Failed to load price list');
        const data = (await res.json()) as PriceListMeta & { items: Product[] };
        if (!cancelled) {
          setProducts(data.items || []);
          setPriceListMeta({
            version: data.version,
            updatedAt: data.updatedAt,
            sourceFileName: data.sourceFileName,
            itemCount: data.itemCount,
          });
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (!cancelled) setIsLoadingCatalog(false);
      }
    }
    fetchCatalog();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(quotations));
    } catch {
      // Ignore storage quota errors
    }
  }, [quotations]);

  const todayIso = getTodayIsoDate();
  const rawActiveQuotation =
    quotations.find((q) => q.id === activeId) ?? quotations[0];
  const activeQuotation: Quotation =
    rawActiveQuotation.date === todayIso
      ? rawActiveQuotation
      : {
          ...rawActiveQuotation,
          date: todayIso,
          validUntil: addDaysIsoDate(
            todayIso,
            rawActiveQuotation.validityDays || 15,
          ),
        };

  const updateActiveQuotation = (updated: Quotation) => {
    const pinnedUpdated: Quotation = {
      ...updated,
      date: todayIso,
      validUntil: addDaysIsoDate(todayIso, updated.validityDays || 15),
    };
    setQuotations((prev) => {
      const idx = prev.findIndex((q) => q.id === activeId);
      if (idx === -1) return [pinnedUpdated, ...prev];
      return prev.map((q, i) => (i === idx ? pinnedUpdated : q));
    });
    if (pinnedUpdated.id !== activeId) {
      setActiveId(pinnedUpdated.id);
    }
  };

  const handleAddProduct = (sku: string) => {
    const prod = products.find((p) => p.sku === sku);
    if (!prod || !activeQuotation) return;

    const pointWiseSpecs = formatPointWiseSpecs({
      material: prod.material,
      size: prod.size,
      capacity: prod.capacity,
    });

    const existingIdx = activeQuotation.lines.findIndex((l) => l.sku === sku);
    const nextLines =
      existingIdx >= 0
        ? activeQuotation.lines.map((l, i) =>
            i === existingIdx ? { ...l, qty: l.qty + 1 } : l,
          )
        : [
            ...activeQuotation.lines,
            {
              sku: prod.sku,
              type: prod.category || 'Street Furniture',
              itemLabel: prod.sku,
              name: prod.name,
              description: pointWiseSpecs,
              image: prod.image,
              unit: prod.unit || 'Nos',
              qty: 1,
              rate: prod.rate,
            },
          ];

    updateActiveQuotation({ ...activeQuotation, lines: nextLines });
  };

  const handleUpdateQty = (sku: string, delta: number) => {
    if (!activeQuotation) return;
    const nextLines = activeQuotation.lines
      .map((l) => (l.sku === sku ? { ...l, qty: l.qty + delta } : l))
      .filter((l) => l.qty > 0);
    updateActiveQuotation({ ...activeQuotation, lines: nextLines });
  };

  const handleClearDraft = () => {
    if (!activeQuotation) return;
    updateActiveQuotation({ ...activeQuotation, lines: [] });
  };

  const handleSaveQuotation = () => {
    if (!activeQuotation) return;
    updateActiveQuotation({ ...activeQuotation, status: 'SAVED' });
  };

  const handleNewQuotation = () => {
    const newId = nextQuotationId(quotations);
    const today = getTodayIsoDate();
    const validUntil = addDaysIsoDate(today, 15);
    const created: Quotation = {
      id: newId,
      company: '',
      attention: '',
      clientEmail: '',
      clientPhone: '',
      customerTrn: '',
      project: '',
      scopeOfWork: 'SCOPE OF WORK: SUPPLY OF URBAN STREET FURNITURE',
      statusLabel: 'Draft',
      date: today,
      validUntil,
      validityDays: 15,
      discountPct: 0,
      vatPct: 5,
      brandOrigin: '"BLUESTREAM"',
      paymentTerms: DEFAULT_PAYMENT_TERMS,
      leadTime: 'To be discussed',
      deliveryTerms: 'To be discussed',
      salesPersonName: 'Vishnu Ravi',
      salesPersonTitle: 'Senior Sales Engineer',
      salesPersonPhone: '+971 55 342 1381',
      salesPersonEmail: 'vishnu@bluestreamme.com',
      terms: STANDARD_TERMS_ITEMS.join('\n'),
      lines: [],
      status: 'DRAFT',
    };
    setQuotations((prev) => [created, ...prev]);
    setActiveId(newId);
    setActiveScreen('builder');
  };

  const handleEditQuotation = (id: string) => {
    setActiveId(id);
    setActiveScreen('builder');
  };

  const handleUploadSuccess = (
    payload: PriceListMeta & { items: Product[] },
  ) => {
    setProducts(payload.items || []);
    setPriceListMeta({
      version: payload.version,
      updatedAt: payload.updatedAt,
      sourceFileName: payload.sourceFileName,
      itemCount: payload.itemCount,
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface font-body">
      <AppHeader
        activeScreen={activeScreen}
        onNavigate={setActiveScreen}
        activeQuotationId={activeQuotation.id}
        activeQuotationStatus={activeQuotation.status}
        savedCount={quotations.length}
        onOpenVisualSearch={() => setIsVisualSearchOpen(true)}
        onDownloadActivePdf={() => {
          void exportQuotationPDF(activeQuotation);
        }}
        onNewQuotation={handleNewQuotation}
      />

      {activeScreen === 'catalog' && (
        <CatalogScreen
          products={products}
          priceListMeta={priceListMeta}
          isLoadingCatalog={isLoadingCatalog}
          activeQuotation={activeQuotation}
          onAddProduct={handleAddProduct}
          onUpdateQty={handleUpdateQty}
          onClearDraft={handleClearDraft}
          onOpenBuilder={() => setActiveScreen('builder')}
          onOpenVisualSearch={() => setIsVisualSearchOpen(true)}
          onOpenUploadPriceList={() => setIsUploadModalOpen(true)}
        />
      )}

      {activeScreen === 'builder' && (
        <QuotationBuilderScreen
          products={products}
          quotation={activeQuotation}
          onChange={updateActiveQuotation}
          onSaveQuotation={handleSaveQuotation}
          onDownloadPdf={() => {
            void exportQuotationPDF(activeQuotation);
          }}
          onDownloadExcel={() => exportQuotationExcel(activeQuotation)}
          onGoToCatalog={() => setActiveScreen('catalog')}
          onAddProduct={handleAddProduct}
        />
      )}

      {activeScreen === 'quotations' && (
        <QuotationsListScreen
          quotations={quotations}
          onEditQuotation={handleEditQuotation}
          onDownloadPdf={(q) => {
            void exportQuotationPDF(q);
          }}
          onDownloadExcel={exportQuotationExcel}
          onNewQuotation={handleNewQuotation}
        />
      )}

      <VisualSearchModal
        isOpen={isVisualSearchOpen}
        onClose={() => setIsVisualSearchOpen(false)}
        products={products}
        onAddProduct={handleAddProduct}
      />

      <PriceListUploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        currentMeta={priceListMeta}
        onUploadSuccess={handleUploadSuccess}
      />
    </div>
  );
}
