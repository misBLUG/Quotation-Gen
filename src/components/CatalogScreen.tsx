import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  FileDown,
  FileSpreadsheet,
  Minus,
  Plus,
  Search,
  Upload,
} from 'lucide-react';
import {
  CATEGORIES,
  MOBILE_CATEGORY_LABELS,
  type PriceListMeta,
  type Product,
} from '../data/catalog';
import {
  calcQuotationTotals,
  fmtAED,
  type Quotation,
} from '../data/quotations';
import { ProductImage } from './ProductImage';

interface CatalogScreenProps {
  products: Product[];
  priceListMeta: PriceListMeta;
  isLoadingCatalog: boolean;
  activeQuotation: Quotation;
  onAddProduct: (sku: string) => void;
  onUpdateQty: (sku: string, delta: number) => void;
  onClearDraft: () => void;
  onOpenBuilder: () => void;
  onOpenVisualSearch: () => void;
  onOpenUploadPriceList: () => void;
}

const PAGE_SIZE = 24;

export function CatalogScreen({
  products,
  priceListMeta,
  isLoadingCatalog,
  activeQuotation,
  onAddProduct,
  onUpdateQty,
  onClearDraft,
  onOpenBuilder,
  onOpenVisualSearch,
  onOpenUploadPriceList,
}: CatalogScreenProps) {
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [page, setPage] = useState<number>(1);

  const availableCategories = useMemo(() => {
    const present = new Set(products.map((p) => p.category));
    const ordered = CATEGORIES.filter((c) => c === 'all' || present.has(c));
    const extra = Array.from(present).filter(
      (c) => !(CATEGORIES as readonly string[]).includes(c),
    );
    return [...ordered, ...extra];
  }, [products]);

  const q = searchQuery.trim().toLowerCase();
  const filtered = useMemo(() => {
    return products.filter((p) => {
      const catOk = activeCategory === 'all' || p.category === activeCategory;
      const qOk =
        !q ||
        p.sku.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.size && p.size.toLowerCase().includes(q)) ||
        (p.material && p.material.toLowerCase().includes(q)) ||
        (p.itemNo !== undefined && String(p.itemNo) === q);
      return catOk && qOk;
    });
  }, [products, activeCategory, q]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  const totals = calcQuotationTotals(activeQuotation);

  return (
    <>
      <main className="flex-1 max-w-[1360px] w-full mx-auto px-gutter-lg md:px-gutter-xl py-gutter-lg md:py-gutter-xl pb-24 lg:pb-gutter-xl grid grid-cols-12 gap-gutter-xl items-start">
        {/* Left 8-col Catalog & Visual Search */}
        <section className="col-span-12 lg:col-span-8 flex flex-col gap-gutter-lg">
          <div className="flex flex-wrap items-end justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <h1 className="font-headline text-headline-lg text-light-on-surface">
                Product Catalog
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {priceListMeta.sourceFileName} · v{priceListMeta.version} · Search by unique code, dimensions, or site photo.
              </p>
            </div>

            {/* Price List Upload + Excel/PDF Full Catalog Download Toolbar */}
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <button
                type="button"
                onClick={onOpenUploadPriceList}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-light-surface-container-lowest text-light-primary border border-light-outline-variant font-label text-label-sm hover:border-light-secondary hover:bg-light-surface-container-low whitespace-nowrap cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Upload Price List</span>
              </button>
              <a
                href="/api/price-list/export/excel"
                download
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-sm hover:border-light-secondary hover:bg-light-surface-container-low whitespace-nowrap"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-success" aria-hidden="true" />
                <span>Excel</span>
              </a>
              <a
                href="/api/price-list/export/pdf"
                download
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-sm hover:border-light-secondary hover:bg-light-surface-container-low whitespace-nowrap"
              >
                <FileDown className="w-3.5 h-3.5 text-light-secondary" aria-hidden="true" />
                <span>PDF</span>
              </a>
            </div>
          </div>

          {/* Desktop Search + Visual Search Bar */}
          <div className="hidden md:flex bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex-wrap sm:flex-nowrap items-center gap-gutter-md">
            <div className="relative flex-1 min-w-[200px] flex items-center">
              <Search
                className="w-5 h-5 text-light-on-surface-variant absolute left-3 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search unique code (e.g. BS-BIN-001), size, material, bench, bollard..."
                className="w-full rounded bg-light-surface border border-light-outline-variant pl-10 pr-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-secondary focus:outline-none focus:ring-1 focus:ring-light-secondary"
              />
            </div>
            <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums whitespace-nowrap">
              {filtered.length} {filtered.length === 1 ? 'item' : 'items'}
            </span>
            <button
              type="button"
              onClick={onOpenVisualSearch}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded bg-light-secondary text-light-on-secondary font-label text-label-lg transition-colors duration-100 hover:bg-light-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-secondary shrink-0 whitespace-nowrap cursor-pointer"
            >
              <Camera className="w-[18px] h-[18px]" aria-hidden="true" />
              <span>Visual Search</span>
            </button>
          </div>

          {/* Mobile Search Input */}
          <div className="md:hidden relative flex items-center">
            <Search
              className="w-[18px] h-[18px] text-light-on-surface-variant absolute left-3 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search code (BS-BIN-001), bench, bin..."
              className="w-full rounded bg-light-surface-container-lowest border border-light-outline-variant pl-9 pr-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-secondary focus:outline-none focus:ring-1 focus:ring-light-secondary"
            />
          </div>

          {/* Category Filter Chips (Desktop wrap, Mobile horizontal scroll) */}
          <div
            className="flex md:flex-wrap items-center gap-gutter-sm overflow-x-auto md:overflow-visible pb-gutter-xs md:pb-0"
            role="group"
            aria-label="Filter by category"
          >
            {availableCategories.map((cat) => {
              const active = activeCategory === cat;
              const desktopLabel = cat === 'all' ? 'All Products' : cat;
              const mobileLabel = MOBILE_CATEGORY_LABELS[cat] ?? cat;
              return (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setActiveCategory(cat);
                    setPage(1);
                  }}
                  className={`inline-flex items-center px-gutter-md py-gutter-xs rounded-full font-label text-label-lg transition-colors duration-100 shrink-0 whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-light-primary text-light-on-primary'
                      : 'bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:border-light-secondary hover:text-light-on-surface'
                  }`}
                >
                  <span className="hidden md:inline">{desktopLabel}</span>
                  <span className="md:hidden">{mobileLabel}</span>
                </button>
              );
            })}
          </div>

          {isLoadingCatalog ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-md">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-72 bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md animate-pulse flex flex-col justify-between"
                >
                  <div className="aspect-[4/3] w-full rounded bg-light-surface-container-low" />
                  <div className="h-4 w-28 rounded bg-light-surface-container-low" />
                  <div className="h-4 w-full rounded bg-light-surface-container-low" />
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl flex flex-col items-center justify-center gap-gutter-md text-center">
              <p className="font-title text-title-md text-light-on-surface">
                No catalog products match your filters
              </p>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Clear your search query or switch back to all categories.
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveCategory('all');
                  setSearchQuery('');
                  setPage(1);
                }}
                className="px-gutter-lg py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <>
              {/* Desktop 3-Column Product Grid */}
              <div className="hidden md:grid grid-cols-2 xl:grid-cols-3 gap-gutter-md items-stretch">
                {pageItems.map((p) => {
                  const inDraft = activeQuotation.lines.find(
                    (l) => l.sku === p.sku,
                  );
                  return (
                    <article
                      key={p.sku}
                      className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col justify-between gap-gutter-md transition-colors duration-100 hover:border-light-secondary"
                    >
                      <div className="flex flex-col gap-gutter-sm">
                        <div className="aspect-[4/3] w-full overflow-hidden rounded bg-white border border-light-outline-variant/50 p-2 flex items-center justify-center">
                          <ProductImage
                            src={p.image}
                            alt={p.name}
                            sku={p.sku}
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <div className="flex items-center justify-between gap-gutter-sm">
                          <span className="font-mono text-mono-sm text-light-secondary bg-light-secondary-container px-gutter-sm py-gutter-xs rounded-full tabular-nums">
                            {p.sku}
                          </span>
                          <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                            {p.itemNo ? `#${p.itemNo} · ` : ''}MOQ {p.moq ?? 1}
                          </span>
                        </div>
                        <h3 className="font-title text-title-md text-light-on-surface line-clamp-2">
                          {p.name}
                        </h3>
                        <p className="font-body text-body-sm text-light-on-surface-variant line-clamp-2">
                          {p.material || p.description}
                        </p>
                      </div>
                      <footer className="flex items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
                        <span className="font-mono text-mono-md text-light-primary tabular-nums">
                          {fmtAED(p.rate)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onAddProduct(p.sku)}
                          className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded font-label text-label-lg hover:opacity-90 transition-colors duration-100 shrink-0 whitespace-nowrap cursor-pointer ${
                            inDraft
                              ? 'bg-light-secondary text-light-on-secondary'
                              : 'bg-light-primary text-light-on-primary'
                          }`}
                        >
                          {inDraft ? (
                            <Check className="w-4 h-4" aria-hidden="true" />
                          ) : (
                            <Plus className="w-4 h-4" aria-hidden="true" />
                          )}
                          <span>
                            {inDraft ? `Added (${inDraft.qty})` : 'Add'}
                          </span>
                        </button>
                      </footer>
                    </article>
                  );
                })}
              </div>

              {/* Mobile Compact Horizontal Product List */}
              <div className="md:hidden flex flex-col gap-gutter-md">
                {pageItems.map((p) => {
                  const inDraft = activeQuotation.lines.find(
                    (l) => l.sku === p.sku,
                  );
                  return (
                    <article
                      key={p.sku}
                      className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-md"
                    >
                      <div className="flex items-start gap-gutter-md">
                        <ProductImage
                          src={p.image}
                          alt={p.name}
                          sku={p.sku}
                          className="w-24 h-20 object-contain bg-white p-1 rounded shrink-0 border border-light-outline-variant/50"
                        />
                        <div className="flex flex-col gap-gutter-xs min-w-0">
                          <div className="flex items-center gap-gutter-sm">
                            <span className="font-mono text-mono-sm text-light-secondary bg-light-secondary-container px-gutter-sm py-gutter-xs rounded-full tabular-nums">
                              {p.sku}
                            </span>
                            <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
                              MOQ {p.moq ?? 1}
                            </span>
                          </div>
                          <h3 className="font-title text-title-md text-light-on-surface line-clamp-2">
                            {p.name}
                          </h3>
                        </div>
                      </div>
                      <footer className="flex items-center justify-between pt-gutter-sm border-t border-light-outline-variant">
                        <span className="font-mono text-mono-md text-light-primary tabular-nums">
                          {fmtAED(p.rate)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onAddProduct(p.sku)}
                          className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded font-label text-label-lg whitespace-nowrap ${
                            inDraft
                              ? 'bg-light-secondary text-light-on-secondary'
                              : 'bg-light-primary text-light-on-primary'
                          }`}
                        >
                          {inDraft ? (
                            <Check className="w-4 h-4" aria-hidden="true" />
                          ) : (
                            <Plus className="w-4 h-4" aria-hidden="true" />
                          )}
                          <span>
                            {inDraft ? `Added (${inDraft.qty})` : 'Add'}
                          </span>
                        </button>
                      </footer>
                    </article>
                  );
                })}
              </div>

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between gap-gutter-md pt-gutter-sm border-t border-light-outline-variant">
                  <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                    Showing {(safePage - 1) * PAGE_SIZE + 1}–
                    {Math.min(safePage * PAGE_SIZE, filtered.length)} of{' '}
                    {filtered.length}
                  </span>
                  <div className="flex items-center gap-gutter-sm">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => {
                        setPage((prev) => Math.max(1, prev - 1));
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="inline-flex items-center gap-1 px-gutter-md py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-sm text-light-on-surface disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                      <span>Prev</span>
                    </button>
                    <span className="font-mono text-mono-sm text-light-primary tabular-nums">
                      {safePage} / {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => {
                        setPage((prev) => Math.min(totalPages, prev + 1));
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="inline-flex items-center gap-1 px-gutter-md py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-sm text-light-on-surface disabled:opacity-40 cursor-pointer"
                    >
                      <span>Next</span>
                      <ChevronRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>

        {/* Right 4-col Persistent Draft Quote Rail (Desktop) */}
        <aside className="hidden lg:flex col-span-4 sticky top-20 bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex-col gap-gutter-lg">
          <div className="flex items-start justify-between gap-gutter-sm pb-gutter-md border-b border-light-outline-variant">
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Draft Quotation
              </h2>
              <span className="font-mono text-mono-sm text-light-secondary tabular-nums">
                {activeQuotation.id} · {activeQuotation.date}
              </span>
            </div>
            <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-mono text-mono-sm tabular-nums whitespace-nowrap">
              {activeQuotation.lines.length}{' '}
              {activeQuotation.lines.length === 1 ? 'item' : 'items'}
            </span>
          </div>

          <div className="flex flex-col gap-gutter-md max-h-[360px] overflow-y-auto pr-gutter-xs">
            {activeQuotation.lines.length === 0 ? (
              <p className="font-body text-body-md text-light-on-surface-variant py-gutter-lg text-center">
                No items in draft. Click Add on any product to start a quotation.
              </p>
            ) : (
              activeQuotation.lines.map((item) => (
                <div
                  key={item.sku}
                  className="flex items-start justify-between gap-gutter-sm p-gutter-sm rounded bg-light-surface-container-low"
                >
                  <div className="flex flex-col gap-gutter-xs min-w-0">
                    <span className="font-mono text-mono-sm text-light-secondary tabular-nums">
                      {item.sku}
                    </span>
                    <span className="font-body text-body-sm text-light-on-surface line-clamp-1">
                      {item.name}
                    </span>
                    <div className="flex items-center gap-gutter-sm">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.sku, -1)}
                        aria-label={`Decrease ${item.sku} quantity`}
                        className="w-6 h-6 rounded border border-light-outline-variant bg-light-surface-container-lowest flex items-center justify-center font-mono text-mono-sm hover:border-light-secondary cursor-pointer"
                      >
                        <Minus className="w-3 h-3" aria-hidden="true" />
                      </button>
                      <span className="font-mono text-mono-sm tabular-nums min-w-[16px] text-center">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.sku, 1)}
                        aria-label={`Increase ${item.sku} quantity`}
                        className="w-6 h-6 rounded border border-light-outline-variant bg-light-surface-container-lowest flex items-center justify-center font-mono text-mono-sm hover:border-light-secondary cursor-pointer"
                      >
                        <Plus className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <span className="font-mono text-mono-sm text-light-primary tabular-nums shrink-0">
                    {fmtAED(item.rate * item.qty)}
                  </span>
                </div>
              ))
            )}
          </div>

          <div className="border-t border-light-outline-variant pt-gutter-md flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between">
              <span className="font-body text-body-md text-light-on-surface-variant">
                Subtotal
              </span>
              <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                {fmtAED(totals.subtotal)}
              </span>
            </div>
            {activeQuotation.discountPct > 0 && (
              <div className="flex items-center justify-between">
                <span className="font-body text-body-md text-light-on-surface-variant">
                  Discount ({activeQuotation.discountPct}%)
                </span>
                <span className="font-mono text-mono-md text-light-error tabular-nums">
                  -{fmtAED(totals.discountAmt)}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="font-body text-body-md text-light-on-surface-variant">
                VAT ({activeQuotation.vatPct}%)
              </span>
              <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                {fmtAED(totals.vatAmt)}
              </span>
            </div>
            <div className="flex items-center justify-between pt-gutter-sm border-t border-light-outline-variant">
              <span className="font-label text-label-lg text-light-on-surface">
                Grand Total
              </span>
              <span className="font-headline text-headline-md text-light-primary tabular-nums">
                {fmtAED(totals.grandTotal)}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            <button
              type="button"
              onClick={onOpenBuilder}
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded bg-light-primary text-light-on-primary font-label text-label-lg transition-colors duration-100 hover:bg-light-primary-container cursor-pointer"
            >
              <span>Open Quotation Builder</span>
              <ArrowRight className="w-[18px] h-[18px]" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onClearDraft}
              disabled={activeQuotation.lines.length === 0}
              className="w-full inline-flex items-center justify-center px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container-low transition-colors duration-100 disabled:opacity-50 cursor-pointer"
            >
              Clear Draft Lines
            </button>
          </div>
        </aside>
      </main>

      {/* Mobile Sticky Bottom Draft Quote Bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-light-primary text-light-on-primary px-gutter-lg py-gutter-sm flex items-center justify-between gap-gutter-md">
        <div className="flex flex-col">
          <span className="font-body text-body-sm text-light-on-primary-container tabular-nums">
            {activeQuotation.lines.length}{' '}
            {activeQuotation.lines.length === 1 ? 'item' : 'items'} · incl.{' '}
            {activeQuotation.vatPct}% VAT
          </span>
          <span className="font-mono text-mono-md text-light-on-primary tabular-nums">
            {fmtAED(totals.grandTotal)}
          </span>
        </div>
        <button
          type="button"
          onClick={onOpenBuilder}
          className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded bg-light-secondary text-light-on-secondary font-label text-label-lg shrink-0 whitespace-nowrap"
        >
          <span>Review Quote</span>
          <ArrowRight className="w-[18px] h-[18px]" aria-hidden="true" />
        </button>
      </div>
    </>
  );
}
