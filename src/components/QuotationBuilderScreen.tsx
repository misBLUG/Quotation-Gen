import { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  FileDown,
  FileSpreadsheet,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import type { Product } from '../data/catalog';
import {
  BLUESTREAM_COMPANY_INFO,
  calcQuotationTotals,
  fmtAED,
  fmtAEDCompact,
  formatFormalDate,
  QUOTATION_NOTES_BULLETS,
  SALES_PERSONS,
  STANDARD_GENERAL_TERMS,
  STANDARD_TERMS_ITEMS,
  type Quotation,
  type QuotationLine,
} from '../data/quotations';
import { ProductImage } from './ProductImage';

interface QuotationBuilderScreenProps {
  products: Product[];
  quotation: Quotation;
  onChange: (updated: Quotation) => void;
  onSaveQuotation: () => void;
  onDownloadPdf: () => void;
  onDownloadExcel: () => Promise<void>;
  onGoToCatalog: () => void;
  onAddProduct: (sku: string) => void;
}

export function QuotationBuilderScreen({
  products,
  quotation,
  onChange,
  onSaveQuotation,
  onDownloadPdf,
  onDownloadExcel,
  onGoToCatalog,
  onAddProduct,
}: QuotationBuilderScreenProps) {
  const [mobileTab, setMobileTab] = useState<'edit' | 'preview'>('edit');
  const [justSaved, setJustSaved] = useState(false);
  const [isExportingExcel, setIsExportingExcel] = useState(false);
  const [selectedAddSku, setSelectedAddSku] = useState<string>('');
  const [showTermsEditor, setShowTermsEditor] = useState(false);
  const [showPage2Preview, setShowPage2Preview] = useState(false);

  const totals = calcQuotationTotals(quotation);

  const handleSaveClick = () => {
    onSaveQuotation();
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 2200);
  };

  const handleExcelClick = async () => {
    setIsExportingExcel(true);
    try {
      await onDownloadExcel();
    } finally {
      setIsExportingExcel(false);
    }
  };

  const updateField = <K extends keyof Quotation>(
    key: K,
    value: Quotation[K],
  ) => {
    onChange({ ...quotation, [key]: value });
  };

  const updateLineField = <K extends keyof QuotationLine>(
    idx: number,
    key: K,
    value: QuotationLine[K],
  ) => {
    const nextLines = quotation.lines.map((l, i) =>
      i === idx ? { ...l, [key]: value } : l,
    );
    updateField('lines', nextLines);
  };

  const removeLine = (idx: number) => {
    const nextLines = quotation.lines.filter((_, i) => i !== idx);
    updateField('lines', nextLines);
  };

  const previewTermsList = (quotation.terms || '')
    .split('\n')
    .map((t) => t.trim())
    .filter(Boolean);
  const activeTermsList =
    previewTermsList.length > 0 ? previewTermsList : STANDARD_TERMS_ITEMS;

  return (
    <>
      <main className="flex-1 max-w-[1360px] w-full mx-auto px-gutter-lg md:px-gutter-xl py-gutter-lg md:py-gutter-xl pb-24 lg:pb-gutter-xl flex flex-col gap-gutter-lg">
        {/* Page Header + Actions */}
        <div className="flex flex-wrap items-center justify-between gap-gutter-md md:gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg text-light-on-surface">
              Sales Quotation Builder
            </h1>
            <p className="hidden md:block font-body text-body-md text-light-on-surface-variant">
              Prepare formal Bluestream Sales Quotations with line-item specs, photos, commercial terms, and Excel/PDF export.
            </p>
          </div>

          {/* Desktop Action Buttons */}
          <div className="hidden lg:flex flex-wrap items-center gap-gutter-sm">
            <button
              type="button"
              onClick={handleSaveClick}
              className="inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded bg-light-surface-container-lowest text-light-primary border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container-low shrink-0 whitespace-nowrap cursor-pointer"
            >
              {justSaved ? (
                <Check
                  className="w-[18px] h-[18px] text-success"
                  aria-hidden="true"
                />
              ) : (
                <Save className="w-[18px] h-[18px]" aria-hidden="true" />
              )}
              <span>{justSaved ? 'Saved to Register' : 'Save Quotation'}</span>
            </button>
            <button
              type="button"
              onClick={handleExcelClick}
              disabled={isExportingExcel}
              className="inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded bg-light-surface-container-lowest text-light-secondary border border-light-secondary/40 font-label text-label-lg hover:bg-light-surface-container-low disabled:opacity-60 shrink-0 whitespace-nowrap cursor-pointer"
            >
              <FileSpreadsheet
                className="w-[18px] h-[18px]"
                aria-hidden="true"
              />
              <span>
                {isExportingExcel ? 'Exporting Excel...' : 'Download Excel'}
              </span>
            </button>
            <button
              type="button"
              onClick={onDownloadPdf}
              className="inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container shrink-0 whitespace-nowrap cursor-pointer"
            >
              <FileDown className="w-[18px] h-[18px]" aria-hidden="true" />
              <span>Download PDF</span>
            </button>
          </div>

          {/* Mobile Edit / A4 Preview Segmented Toggle */}
          <div className="lg:hidden inline-flex rounded bg-light-surface-container-low p-gutter-xs border border-light-outline-variant">
            <button
              type="button"
              onClick={() => setMobileTab('edit')}
              className={`px-gutter-md py-gutter-xs rounded font-label text-label-sm whitespace-nowrap ${
                mobileTab === 'edit'
                  ? 'bg-light-primary text-light-on-primary'
                  : 'text-light-on-surface-variant'
              }`}
            >
              Edit
            </button>
            <button
              type="button"
              onClick={() => setMobileTab('preview')}
              className={`px-gutter-md py-gutter-xs rounded font-label text-label-sm whitespace-nowrap ${
                mobileTab === 'preview'
                  ? 'bg-light-primary text-light-on-primary'
                  : 'text-light-on-surface-variant'
              }`}
            >
              A4 Preview
            </button>
          </div>
        </div>

        {/* 12-Col Split: Left 6-col Form + Line Items | Right 6-col Live A4 Preview */}
        <div className="grid grid-cols-12 gap-gutter-xl items-start">
          {/* Left Editor Column */}
          <section
            className={`col-span-12 lg:col-span-6 flex flex-col gap-gutter-lg ${
              mobileTab === 'edit' ? 'flex' : 'hidden lg:flex'
            }`}
          >
            {/* Customer & Project Metadata Card */}
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  Client &amp; Quotation Header
                </h2>
                <span className="font-mono text-mono-sm text-light-secondary tabular-nums">
                  No.{quotation.id}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg text-light-on-surface">
                    Quotation No.
                  </span>
                  <input
                    type="text"
                    value={quotation.id}
                    onChange={(e) => updateField('id', e.target.value)}
                    placeholder="BS-QT-25-26-00..."
                    className="w-full rounded bg-light-surface border border-light-outline-variant px-gutter-md py-gutter-sm font-mono text-mono-sm text-light-on-surface tabular-nums focus:border-light-secondary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg text-light-on-surface">
                    Quotation Date (Current Date)
                  </span>
                  <input
                    type="date"
                    value={quotation.date}
                    readOnly
                    aria-readonly="true"
                    className="w-full rounded bg-light-surface-container-low border border-light-outline-variant px-gutter-md py-gutter-sm font-mono text-mono-sm text-light-on-surface-variant cursor-default focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs sm:col-span-2">
                  <span className="font-label text-label-lg text-light-on-surface">
                    Client Company
                  </span>
                  <input
                    type="text"
                    value={quotation.company}
                    onChange={(e) => updateField('company', e.target.value)}
                    placeholder="e.g. ARADA DEVELOPMENTS LLC"
                    className="w-full rounded bg-light-surface border border-light-outline-variant px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:border-light-secondary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg text-light-on-surface">
                    Contact Name
                  </span>
                  <input
                    type="text"
                    value={quotation.attention}
                    onChange={(e) => updateField('attention', e.target.value)}
                    placeholder="e.g. Mr. Midhun Tomy"
                    className="w-full rounded bg-light-surface border border-light-outline-variant px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:border-light-secondary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg text-light-on-surface">
                    Contact Email
                  </span>
                  <input
                    type="email"
                    value={quotation.clientEmail}
                    onChange={(e) => updateField('clientEmail', e.target.value)}
                    placeholder="name@company.ae"
                    className="w-full rounded bg-light-surface border border-light-outline-variant px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:border-light-secondary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg text-light-on-surface">
                    Mobile / Phone
                  </span>
                  <input
                    type="text"
                    value={quotation.clientPhone}
                    onChange={(e) => updateField('clientPhone', e.target.value)}
                    placeholder="+971 4 607 3300"
                    className="w-full rounded bg-light-surface border border-light-outline-variant px-gutter-md py-gutter-sm font-mono text-mono-sm text-light-on-surface focus:border-light-secondary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg text-light-on-surface">
                    Status
                  </span>
                  <input
                    type="text"
                    value={quotation.statusLabel}
                    onChange={(e) => updateField('statusLabel', e.target.value)}
                    placeholder="Job in hand"
                    className="w-full rounded bg-light-surface border border-light-outline-variant px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:border-light-secondary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs sm:col-span-2">
                  <span className="font-label text-label-lg text-light-on-surface">
                    Project Name
                  </span>
                  <input
                    type="text"
                    value={quotation.project}
                    onChange={(e) => updateField('project', e.target.value)}
                    placeholder="Project title or site name (optional)"
                    className="w-full rounded bg-light-surface border border-light-outline-variant px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:border-light-secondary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs sm:col-span-2">
                  <span className="font-label text-label-lg text-light-on-surface">
                    Scope of Work Banner
                  </span>
                  <input
                    type="text"
                    value={quotation.scopeOfWork}
                    onChange={(e) => updateField('scopeOfWork', e.target.value)}
                    placeholder="SCOPE OF WORK: SUPPLY OF STONE BOLLARDS"
                    className="w-full rounded bg-light-surface border border-light-outline-variant px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:border-light-secondary focus:outline-none"
                  />
                </label>
              </div>
            </div>

            {/* Line Items Card */}
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  Quotation Line Items ({quotation.lines.length})
                </h2>
                <button
                  type="button"
                  onClick={onGoToCatalog}
                  className="font-label text-label-lg text-light-secondary hover:underline whitespace-nowrap cursor-pointer"
                >
                  + Add from Catalog
                </button>
              </div>

              <div className="flex flex-col gap-gutter-md">
                {quotation.lines.length === 0 ? (
                  <p className="font-body text-body-md text-light-on-surface-variant py-gutter-md text-center bg-light-surface-container-low rounded">
                    No line items yet. Add products from the catalog or quick-select below.
                  </p>
                ) : (
                  quotation.lines.map((l, idx) => (
                    <div
                      key={`${l.sku}-${idx}`}
                      className="p-gutter-md rounded bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-sm"
                    >
                      <div className="flex items-start justify-between gap-gutter-sm">
                        <div className="flex items-center gap-gutter-sm min-w-0">
                          <div className="w-12 h-12 rounded border border-light-outline-variant bg-light-surface-container-lowest overflow-hidden shrink-0">
                            <ProductImage
                              sku={l.sku}
                              src={l.image || ''}
                              alt={l.name}
                              className="w-full h-full object-contain"
                            />
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="font-mono text-mono-sm text-light-secondary tabular-nums">
                              #{idx + 1} · {l.sku}
                            </span>
                            <span className="font-title text-title-sm text-light-on-surface line-clamp-1">
                              {l.name}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeLine(idx)}
                          aria-label={`Remove ${l.sku}`}
                          className="p-1 text-light-on-surface-variant hover:text-light-error transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-gutter-sm">
                        <label className="flex flex-col gap-1 col-span-1 sm:col-span-2">
                          <span className="font-label text-label-sm text-light-on-surface-variant">
                            Type
                          </span>
                          <input
                            type="text"
                            value={l.type}
                            onChange={(e) =>
                              updateLineField(idx, 'type', e.target.value)
                            }
                            className="w-full rounded bg-light-surface-container-lowest border border-light-outline-variant px-gutter-sm py-1 font-body text-body-sm text-light-on-surface focus:border-light-secondary focus:outline-none"
                          />
                        </label>
                        <label className="flex flex-col gap-1 col-span-1 sm:col-span-3">
                          <span className="font-label text-label-sm text-light-on-surface-variant">
                            Item Label
                          </span>
                          <input
                            type="text"
                            value={l.itemLabel}
                            onChange={(e) =>
                              updateLineField(idx, 'itemLabel', e.target.value)
                            }
                            className="w-full rounded bg-light-surface-container-lowest border border-light-outline-variant px-gutter-sm py-1 font-body text-body-sm text-light-on-surface focus:border-light-secondary focus:outline-none"
                          />
                        </label>

                        <label className="flex flex-col gap-1">
                          <span className="font-label text-label-sm text-light-on-surface-variant">
                            Qty
                          </span>
                          <input
                            type="number"
                            min={1}
                            value={l.qty}
                            onChange={(e) =>
                              updateLineField(
                                idx,
                                'qty',
                                Math.max(1, parseInt(e.target.value, 10) || 1),
                              )
                            }
                            className="w-full rounded bg-light-surface-container-lowest border border-light-outline-variant px-gutter-sm py-1 font-mono text-mono-sm text-right tabular-nums focus:border-light-secondary focus:outline-none"
                          />
                        </label>
                        <label className="flex flex-col gap-1">
                          <span className="font-label text-label-sm text-light-on-surface-variant">
                            Unit
                          </span>
                          <input
                            type="text"
                            value={l.unit}
                            onChange={(e) =>
                              updateLineField(idx, 'unit', e.target.value)
                            }
                            className="w-full rounded bg-light-surface-container-lowest border border-light-outline-variant px-gutter-sm py-1 font-body text-body-sm text-light-on-surface focus:border-light-secondary focus:outline-none"
                          />
                        </label>
                        <label className="flex flex-col gap-1 col-span-2 sm:col-span-2">
                          <span className="font-label text-label-sm text-light-on-surface-variant">
                            Unit Selling Price (AED)
                          </span>
                          <input
                            type="number"
                            min={0}
                            step={0.01}
                            value={l.rate}
                            onChange={(e) =>
                              updateLineField(
                                idx,
                                'rate',
                                Math.max(0, parseFloat(e.target.value) || 0),
                              )
                            }
                            className="w-full rounded bg-light-surface-container-lowest border border-light-outline-variant px-gutter-sm py-1 font-mono text-mono-sm text-right tabular-nums focus:border-light-secondary focus:outline-none"
                          />
                        </label>
                        <div className="flex flex-col justify-end items-end col-span-2 sm:col-span-1">
                          <span className="font-label text-label-sm text-light-on-surface-variant">
                            Total
                          </span>
                          <span className="font-mono text-mono-sm text-light-primary tabular-nums py-1">
                            {fmtAEDCompact(l.qty * l.rate)}
                          </span>
                        </div>
                      </div>

                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-sm text-light-on-surface-variant">
                          Specification &amp; Size Description (Point-wise)
                        </span>
                        <textarea
                          rows={4}
                          value={l.description}
                          onChange={(e) =>
                            updateLineField(idx, 'description', e.target.value)
                          }
                          className="w-full rounded bg-light-surface-container-lowest border border-light-outline-variant px-gutter-sm py-1 font-body text-body-sm text-light-on-surface focus:border-light-secondary focus:outline-none"
                        />
                      </label>
                    </div>
                  ))
                )}
              </div>

              {/* Quick Inline Catalog SKU Adder */}
              <div className="flex items-center gap-gutter-sm">
                <select
                  aria-label="Quick add catalog product"
                  value={selectedAddSku}
                  onChange={(e) => setSelectedAddSku(e.target.value)}
                  className="flex-1 min-w-0 rounded bg-light-surface border border-light-outline-variant px-gutter-md py-gutter-sm font-body text-body-sm text-light-on-surface focus:border-light-secondary focus:outline-none"
                >
                  <option value="">
                    Quick-add by unique code ({products.length} items)...
                  </option>
                  {products.map((p) => (
                    <option key={p.sku} value={p.sku}>
                      {p.sku} — {p.name} ({fmtAED(p.rate)})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!selectedAddSku}
                  onClick={() => {
                    if (selectedAddSku) {
                      onAddProduct(selectedAddSku);
                      setSelectedAddSku('');
                    }
                  }}
                  className="inline-flex items-center gap-1 px-gutter-md py-gutter-sm rounded bg-light-secondary text-light-on-secondary font-label text-label-lg disabled:opacity-40 cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Add</span>
                </button>
              </div>
            </div>

            {/* Commercial Terms, Tax & Signatory Card */}
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Commercial Terms, Tax &amp; Signatory
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg text-light-on-surface">
                    Brand &amp; Origin
                  </span>
                  <input
                    type="text"
                    value={quotation.brandOrigin}
                    onChange={(e) => updateField('brandOrigin', e.target.value)}
                    className="w-full rounded bg-light-surface border border-light-outline-variant px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:border-light-secondary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg text-light-on-surface">
                    Payment Terms
                  </span>
                  <input
                    type="text"
                    value={quotation.paymentTerms}
                    onChange={(e) => updateField('paymentTerms', e.target.value)}
                    className="w-full rounded bg-light-surface border border-light-outline-variant px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:border-light-secondary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg text-light-on-surface">
                    Lead time
                  </span>
                  <input
                    type="text"
                    value={quotation.leadTime}
                    onChange={(e) => updateField('leadTime', e.target.value)}
                    className="w-full rounded bg-light-surface border border-light-outline-variant px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:border-light-secondary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg text-light-on-surface">
                    Delivery terms
                  </span>
                  <input
                    type="text"
                    value={quotation.deliveryTerms}
                    onChange={(e) =>
                      updateField('deliveryTerms', e.target.value)
                    }
                    className="w-full rounded bg-light-surface border border-light-outline-variant px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:border-light-secondary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg text-light-on-surface">
                    Discount (%)
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={0.5}
                    value={quotation.discountPct}
                    onChange={(e) =>
                      updateField(
                        'discountPct',
                        Math.min(
                          100,
                          Math.max(0, parseFloat(e.target.value) || 0),
                        ),
                      )
                    }
                    className="w-full rounded bg-light-surface border border-light-outline-variant px-gutter-md py-gutter-sm font-mono text-mono-sm text-light-on-surface tabular-nums focus:border-light-secondary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg text-light-on-surface">
                    UAE VAT (%)
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={0.5}
                    value={quotation.vatPct}
                    onChange={(e) =>
                      updateField(
                        'vatPct',
                        Math.min(
                          100,
                          Math.max(0, parseFloat(e.target.value) || 0),
                        ),
                      )
                    }
                    className="w-full rounded bg-light-surface border border-light-outline-variant px-gutter-md py-gutter-sm font-mono text-mono-sm text-light-on-surface tabular-nums focus:border-light-secondary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs sm:col-span-2">
                  <span className="font-label text-label-lg text-light-on-surface">
                    Select Sales Person
                  </span>
                  <select
                    aria-label="Select Sales Person"
                    value={
                      SALES_PERSONS.find(
                        (p) =>
                          p.name === quotation.salesPersonName &&
                          p.email === quotation.salesPersonEmail,
                      )?.id ?? 'custom'
                    }
                    onChange={(e) => {
                      const selected = SALES_PERSONS.find(
                        (p) => p.id === e.target.value,
                      );
                      if (selected) {
                        onChange({
                          ...quotation,
                          salesPersonName: selected.name,
                          salesPersonTitle: selected.title,
                          salesPersonPhone: selected.phone,
                          salesPersonEmail: selected.email,
                        });
                      }
                    }}
                    className="w-full rounded bg-light-surface border border-light-outline-variant px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:border-light-secondary focus:outline-none"
                  >
                    {SALES_PERSONS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — {p.title} ({p.phone})
                      </option>
                    ))}
                    <option value="custom">Custom Sales Person</option>
                  </select>
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg text-light-on-surface">
                    Sales Person Name
                  </span>
                  <input
                    type="text"
                    value={quotation.salesPersonName}
                    onChange={(e) =>
                      updateField('salesPersonName', e.target.value)
                    }
                    className="w-full rounded bg-light-surface border border-light-outline-variant px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:border-light-secondary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg text-light-on-surface">
                    Designation / Title
                  </span>
                  <input
                    type="text"
                    value={quotation.salesPersonTitle}
                    onChange={(e) =>
                      updateField('salesPersonTitle', e.target.value)
                    }
                    className="w-full rounded bg-light-surface border border-light-outline-variant px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:border-light-secondary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg text-light-on-surface">
                    Sales Person Phone
                  </span>
                  <input
                    type="text"
                    value={quotation.salesPersonPhone}
                    onChange={(e) =>
                      updateField('salesPersonPhone', e.target.value)
                    }
                    className="w-full rounded bg-light-surface border border-light-outline-variant px-gutter-md py-gutter-sm font-mono text-mono-sm text-light-on-surface focus:border-light-secondary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg text-light-on-surface">
                    Sales Person Email
                  </span>
                  <input
                    type="email"
                    value={quotation.salesPersonEmail}
                    onChange={(e) =>
                      updateField('salesPersonEmail', e.target.value)
                    }
                    className="w-full rounded bg-light-surface border border-light-outline-variant px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:border-light-secondary focus:outline-none"
                  />
                </label>
              </div>

              <div className="pt-gutter-sm border-t border-light-outline-variant">
                <button
                  type="button"
                  onClick={() => setShowTermsEditor((prev) => !prev)}
                  className="inline-flex items-center gap-1 font-label text-label-md text-light-secondary cursor-pointer"
                >
                  {showTermsEditor ? (
                    <ChevronUp className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>
                    {showTermsEditor
                      ? 'Hide Terms & Conditions Clauses'
                      : `Edit Terms & Conditions Clauses (${activeTermsList.length})`}
                  </span>
                </button>
                {showTermsEditor && (
                  <textarea
                    rows={8}
                    value={quotation.terms}
                    onChange={(e) => updateField('terms', e.target.value)}
                    className="mt-gutter-sm w-full rounded bg-light-surface border border-light-outline-variant px-gutter-md py-gutter-sm font-body text-body-sm text-light-on-surface focus:border-light-secondary focus:outline-none"
                  />
                )}
              </div>
            </div>
          </section>

          {/* Right Live A4 Formal Sales Quotation Preview (Matching BS-QT-25-26-00061) */}
          <section
            className={`col-span-12 lg:col-span-6 bg-white border border-light-outline-variant rounded-md p-gutter-lg sm:p-gutter-xl flex-col gap-gutter-md text-[#141820] shadow-xs ${
              mobileTab === 'preview' ? 'flex' : 'hidden lg:flex'
            }`}
          >
            {/* Top-Right Bluestream Letterhead Logo */}
            <div className="flex justify-end pb-gutter-xs">
              <img
                src={BLUESTREAM_COMPANY_INFO.logoPath}
                alt="BLUESTREAM"
                className="h-5 w-auto object-contain"
              />
            </div>

            {/* Header Block */}
            <div className="border-t-2 border-b-2 border-[#801014] py-gutter-sm grid grid-cols-12 gap-gutter-md items-start">
              <div className="col-span-12 sm:col-span-6 flex flex-col gap-0.5">
                <span className="font-headline text-[19px] leading-tight tracking-tight text-[#801014]">
                  SALES QUOTATION
                </span>
                <span className="font-mono text-mono-sm text-[#141820] tabular-nums">
                  No.{quotation.id}
                </span>
              </div>
              <div className="col-span-12 sm:col-span-6 flex flex-col gap-0.5 text-[12px] leading-snug">
                <span>
                  <strong>Date:</strong> {formatFormalDate(quotation.date)}
                </span>
                <span>
                  <strong>Name:</strong> {quotation.attention || '—'}
                </span>
                <span>
                  <strong>Email:</strong> {quotation.clientEmail || '—'}
                </span>
                <span>
                  <strong>Mob:</strong> {quotation.clientPhone || '—'}
                </span>
              </div>
            </div>

            {/* QUOTATION FROM */}
            <div className="border-b-2 border-[#801014] pb-gutter-sm flex flex-col gap-0.5 text-[12px] leading-snug">
              <span className="font-bold text-[#801014] uppercase text-[11px]">
                QUOTATION FROM :
              </span>
              <span className="font-semibold">
                {BLUESTREAM_COMPANY_INFO.name}
              </span>
              <span>{BLUESTREAM_COMPANY_INFO.addressLine1}</span>
              <span>{BLUESTREAM_COMPANY_INFO.addressLine2}</span>
            </div>

            {/* PROJECT / CLIENT / STATUS */}
            <div className="grid grid-cols-12 gap-y-1 text-[12px]">
              <div className="col-span-3 font-bold text-[#801014]">PROJECT</div>
              <div className="col-span-9">{quotation.project || '—'}</div>
              <div className="col-span-3 font-bold text-[#801014]">CLIENT</div>
              <div className="col-span-9 font-medium">
                {quotation.company || 'Unnamed Customer'}
              </div>
              <div className="col-span-3 font-bold text-[#801014]">STATUS</div>
              <div className="col-span-9">
                {quotation.statusLabel || 'Job in hand'}
              </div>
            </div>

            {/* SCOPE OF WORK Banner + 7-Col Table */}
            <div className="w-full overflow-x-auto">
              <div className="min-w-[540px] border border-[#b8780c]">
                <div className="bg-[#801014] text-white text-center font-bold text-[11px] py-1.5 px-2 uppercase">
                  {quotation.scopeOfWork ||
                    'SCOPE OF WORK: SUPPLY OF URBAN STREET FURNITURE'}
                </div>

                <table className="w-full border-collapse text-[11px]">
                  <thead>
                    <tr className="bg-[#801014] text-white">
                      <th className="border border-[#b8780c] px-1.5 py-1 text-center font-medium w-8">
                        SR
                      </th>
                      <th className="border border-[#b8780c] px-1 py-1 text-center font-medium w-10">
                        TYPE
                      </th>
                      <th className="border border-[#b8780c] px-1 py-1 text-center font-medium w-11">
                        ITEM
                      </th>
                      <th className="border border-[#b8780c] px-2 py-1 text-center font-medium">
                        DESCRIPTION
                      </th>
                      <th className="border border-[#b8780c] px-1.5 py-1 text-center font-medium w-16">
                        QTY
                      </th>
                      <th className="border border-[#b8780c] px-1.5 py-1 text-center font-medium w-24">
                        UNIT SELLING PRICE
                      </th>
                      <th className="border border-[#b8780c] px-1.5 py-1 text-center font-medium w-24">
                        TOTAL (AED)
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {quotation.lines.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          className="border border-[#b8780c] py-6 text-center text-light-on-surface-variant"
                        >
                          No line items added yet.
                        </td>
                      </tr>
                    ) : (
                      quotation.lines.map((l, idx) => (
                        <tr key={`${l.sku}-${idx}`}>
                          <td className="border border-[#b8780c] px-1.5 py-2 text-center align-middle tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="border border-[#b8780c] px-1 py-2 text-center align-middle">
                            <div className="flex items-center justify-center min-h-[96px]">
                              <span className="[writing-mode:vertical-rl] rotate-180 whitespace-nowrap leading-tight text-[10.5px]">
                                {l.type || 'Street Furniture'}
                              </span>
                            </div>
                          </td>
                          <td className="border border-[#b8780c] px-1 py-2 text-center align-middle">
                            <div className="flex items-center justify-center min-h-[96px]">
                              <span className="[writing-mode:vertical-rl] rotate-180 whitespace-nowrap leading-tight text-[10.5px]">
                                {l.itemLabel || l.sku}
                                {l.sku && l.sku !== l.itemLabel ? ` (${l.sku})` : ''}
                              </span>
                            </div>
                          </td>
                          <td className="border border-[#b8780c] px-2 py-2 align-top">
                            <div className="font-bold underline underline-offset-2">
                              {l.name}
                            </div>
                            {l.description && l.description !== l.name && (
                              <div className="whitespace-pre-line text-[10.5px] leading-snug mt-1">
                                {l.description}
                              </div>
                            )}
                            {(l.image || l.secondaryImage) && (
                              <div className="mt-2 flex items-center justify-center gap-3">
                                {l.image && (
                                  <img
                                    src={l.image}
                                    alt={l.name}
                                    className="max-h-24 w-auto object-contain"
                                  />
                                )}
                                {l.secondaryImage && (
                                  <img
                                    src={l.secondaryImage}
                                    alt={`${l.name} detail`}
                                    className="max-h-24 w-auto object-contain"
                                  />
                                )}
                              </div>
                            )}
                          </td>
                          <td className="border border-[#b8780c] px-1.5 py-2 text-center align-middle tabular-nums whitespace-nowrap">
                            {l.qty} {l.unit || 'Nos'}
                          </td>
                          <td className="border border-[#b8780c] px-1.5 py-2 text-center align-middle font-mono tabular-nums whitespace-nowrap">
                            {fmtAEDCompact(l.rate)}
                          </td>
                          <td className="border border-[#b8780c] px-1.5 py-2 text-center align-middle font-mono font-semibold tabular-nums whitespace-nowrap">
                            {fmtAEDCompact(l.qty * l.rate)}
                          </td>
                        </tr>
                      ))
                    )}

                    {/* Subtotal / Discount / VAT / Grand Total */}
                    <tr>
                      <td
                        colSpan={6}
                        className="border border-[#b8780c] px-2 py-1 text-right font-semibold"
                      >
                        Subtotal
                      </td>
                      <td className="border border-[#b8780c] px-1.5 py-1 text-center font-mono font-semibold tabular-nums">
                        {fmtAEDCompact(totals.subtotal)}
                      </td>
                    </tr>
                    {quotation.discountPct > 0 && (
                      <tr>
                        <td
                          colSpan={6}
                          className="border border-[#b8780c] px-2 py-1 text-right font-semibold"
                        >
                          Discount ({quotation.discountPct}%)
                        </td>
                        <td className="border border-[#b8780c] px-1.5 py-1 text-center font-mono font-semibold text-light-error tabular-nums">
                          -{fmtAEDCompact(totals.discountAmt)}
                        </td>
                      </tr>
                    )}
                    <tr>
                      <td
                        colSpan={6}
                        className="border border-[#b8780c] px-2 py-1 text-right font-semibold"
                      >
                        VAT {quotation.vatPct}%
                      </td>
                      <td className="border border-[#b8780c] px-1.5 py-1 text-center font-mono font-semibold tabular-nums">
                        {fmtAEDCompact(totals.vatAmt)}
                      </td>
                    </tr>
                    <tr>
                      <td
                        colSpan={6}
                        className="border border-[#b8780c] px-2 py-1 text-right font-bold"
                      >
                        Total Value in AED
                      </td>
                      <td className="border border-[#b8780c] px-1.5 py-1 text-center font-mono font-bold tabular-nums">
                        {fmtAEDCompact(totals.grandTotal)}
                      </td>
                    </tr>

                    {/* Commercial Terms */}
                    <tr>
                      <td
                        colSpan={3}
                        className="border border-[#b8780c] px-2 py-1 font-bold"
                      >
                        Brand &amp; Origin
                      </td>
                      <td
                        colSpan={4}
                        className="border border-[#b8780c] px-2 py-1 font-semibold"
                      >
                        {quotation.brandOrigin || '"BLUESTREAM"'}
                      </td>
                    </tr>
                    <tr>
                      <td
                        colSpan={3}
                        className="border border-[#b8780c] px-2 py-1 font-bold"
                      >
                        Payment Terms
                      </td>
                      <td
                        colSpan={4}
                        className="border border-[#b8780c] px-2 py-1 font-semibold"
                      >
                        {quotation.paymentTerms || '30 Days'}
                      </td>
                    </tr>
                    <tr>
                      <td
                        colSpan={3}
                        className="border border-[#b8780c] px-2 py-1 font-bold"
                      >
                        Lead time
                      </td>
                      <td
                        colSpan={4}
                        className="border border-[#b8780c] px-2 py-1 font-semibold"
                      >
                        {quotation.leadTime || 'To be discussed'}
                      </td>
                    </tr>
                    <tr>
                      <td
                        colSpan={3}
                        className="border border-[#b8780c] px-2 py-1 font-bold"
                      >
                        Delivery terms
                      </td>
                      <td
                        colSpan={4}
                        className="border border-[#b8780c] px-2 py-1 font-semibold"
                      >
                        {quotation.deliveryTerms || 'To be discussed'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Page 2 Preview Toggle (Notes, Bank/Cheque, Signatory & Terms & Conditions) */}
            <div className="border-t border-light-outline-variant pt-gutter-sm">
              <button
                type="button"
                onClick={() => setShowPage2Preview((prev) => !prev)}
                className="inline-flex items-center gap-1 font-label text-label-md text-[#801014] cursor-pointer"
              >
                {showPage2Preview ? (
                  <ChevronUp className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-4 h-4" aria-hidden="true" />
                )}
                <span>
                  {showPage2Preview
                    ? 'Hide Page 2 (Payment Details, Signatory & Terms & Conditions)'
                    : 'Preview Page 2 (Payment Details, Signatory & Terms & Conditions)'}
                </span>
              </button>

              {showPage2Preview && (
                <div className="mt-gutter-md flex flex-col gap-gutter-sm text-[11px] leading-snug bg-light-surface p-gutter-md rounded border border-light-outline-variant">
                  <ul className="list-disc pl-4 space-y-0.5">
                    {QUOTATION_NOTES_BULLETS.map((note, i) => (
                      <li key={i}>
                        {note.replace(
                          '{VALIDITY}',
                          String(quotation.validityDays || 15),
                        )}
                      </li>
                    ))}
                  </ul>
                  <div className="space-y-0.5">
                    <p>Payments can be made by Cheque or Bank Transfer.</p>
                    <p className="font-semibold">Cheque Payment Details:</p>
                    <p>
                      Cheques should be made in favor of &quot;
                      {BLUESTREAM_COMPANY_INFO.chequePayee}&quot;
                    </p>
                    <p className="font-semibold pt-1">Bank Transfer Details:</p>
                    <p>
                      If payment is made by bank transfer or ATM deposit, please
                      send the transfer or deposit reference details via email.
                    </p>
                  </div>
                  <div className="font-semibold pt-1">
                    <div>Thanks &amp; Regards,</div>
                    <div>{quotation.salesPersonName}</div>
                    <div>{quotation.salesPersonTitle}</div>
                    <div>{quotation.salesPersonPhone}</div>
                    <div>{quotation.salesPersonEmail}</div>
                  </div>
                  <div className="border border-[#141820] text-center font-bold py-1 mt-1">
                    TERMS &amp; CONDITIONS
                  </div>
                  <ul className="list-disc pl-4 space-y-0.5 text-[10px]">
                    {activeTermsList.map((clause, i) => (
                      <li key={i}>{clause}</li>
                    ))}
                  </ul>
                  <div className="font-bold text-[10.5px] pt-1">General:</div>
                  <ul className="list-disc pl-4 space-y-0.5 text-[10px]">
                    {STANDARD_GENERAL_TERMS.map((g, i) => (
                      <li key={i}>{g}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </section>
        </div>
      </main>

      {/* Mobile Sticky Bottom Total, Excel & Save Bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-light-primary text-light-on-primary px-gutter-lg py-gutter-sm flex items-center justify-between gap-gutter-sm">
        <div className="flex flex-col min-w-0">
          <span className="font-body text-body-sm text-light-on-primary-container truncate">
            Total (incl. {quotation.vatPct}% VAT)
          </span>
          <span className="font-mono text-mono-md text-light-on-primary tabular-nums">
            {fmtAED(totals.grandTotal)}
          </span>
        </div>
        <div className="flex items-center gap-gutter-xs shrink-0">
          <button
            type="button"
            onClick={handleExcelClick}
            disabled={isExportingExcel}
            className="inline-flex items-center gap-1 px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest text-light-primary font-label text-label-sm shrink-0 whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
            <span>Excel</span>
          </button>
          <button
            type="button"
            onClick={handleSaveClick}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-secondary text-light-on-secondary font-label text-label-sm shrink-0 whitespace-nowrap"
          >
            <span>{justSaved ? 'Saved' : 'Save'}</span>
          </button>
        </div>
      </div>
    </>
  );
}
