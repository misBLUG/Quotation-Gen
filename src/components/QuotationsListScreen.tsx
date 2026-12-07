import { Download, FileSpreadsheet, Plus } from 'lucide-react';
import {
  calcQuotationTotals,
  fmtAED,
  type Quotation,
} from '../data/quotations';

interface QuotationsListScreenProps {
  quotations: Quotation[];
  onEditQuotation: (id: string) => void;
  onDownloadPdf: (quotation: Quotation) => void;
  onDownloadExcel: (quotation: Quotation) => Promise<void>;
  onNewQuotation: () => void;
}

export function QuotationsListScreen({
  quotations,
  onEditQuotation,
  onDownloadPdf,
  onDownloadExcel,
  onNewQuotation,
}: QuotationsListScreenProps) {
  const totalQuotedValue = quotations.reduce(
    (sum, q) => sum + calcQuotationTotals(q).grandTotal,
    0,
  );

  return (
    <main className="flex-1 max-w-[1360px] w-full mx-auto px-gutter-lg md:px-gutter-xl py-gutter-lg md:py-gutter-xl flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-end justify-between gap-gutter-lg">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            Saved Quotations
          </h1>
          <p className="hidden md:block font-body text-body-md text-light-on-surface-variant">
            Manage formal AED Sales Quotations and export formatted Excel (.xlsx) or 2-page PDF files with Bluestream Environmental Technology LLC letterhead.
          </p>
        </div>
        <button
          type="button"
          onClick={onNewQuotation}
          className="hidden md:inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container shrink-0 whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-[18px] h-[18px]" aria-hidden="true" />
          <span>New Quotation</span>
        </button>
      </div>

      {/* Summary Metrics (Desktop) */}
      <div className="hidden md:grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm text-light-on-surface-variant uppercase">
            Total Quotations
          </span>
          <span className="font-headline text-headline-lg text-light-primary tabular-nums">
            {quotations.length}
          </span>
        </div>
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm text-light-on-surface-variant uppercase">
            Total Quoted Value
          </span>
          <span className="font-mono text-headline-lg text-light-primary tabular-nums">
            {fmtAED(totalQuotedValue)}
          </span>
        </div>
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm text-light-on-surface-variant uppercase">
            VAT Rate Applied
          </span>
          <span className="font-mono text-headline-lg text-light-secondary tabular-nums">
            5.0% UAE
          </span>
        </div>
      </div>

      {/* Desktop Quotations Data Table */}
      <div className="hidden md:block w-full overflow-x-auto bg-light-surface-container-lowest border border-light-outline-variant rounded-md">
        <table className="w-full text-left border-collapse">
          <thead className="bg-light-primary text-light-on-primary">
            <tr>
              <th
                scope="col"
                className="px-gutter-lg py-gutter-md font-label text-label-sm uppercase"
              >
                Quotation No.
              </th>
              <th
                scope="col"
                className="px-gutter-lg py-gutter-md font-label text-label-sm uppercase"
              >
                Client &amp; Scope
              </th>
              <th
                scope="col"
                className="px-gutter-lg py-gutter-md font-label text-label-sm uppercase"
              >
                Date
              </th>
              <th
                scope="col"
                className="px-gutter-lg py-gutter-md font-label text-label-sm uppercase"
              >
                Status
              </th>
              <th
                scope="col"
                className="px-gutter-lg py-gutter-md font-label text-label-sm uppercase text-right"
              >
                Items
              </th>
              <th
                scope="col"
                className="px-gutter-lg py-gutter-md font-label text-label-sm uppercase text-right"
              >
                Total (AED)
              </th>
              <th
                scope="col"
                className="px-gutter-lg py-gutter-md font-label text-label-sm uppercase text-right"
              >
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant">
            {quotations.map((q) => {
              const total = calcQuotationTotals(q).grandTotal;
              return (
                <tr
                  key={q.id}
                  className="hover:bg-light-surface-container-low transition-colors duration-100"
                >
                  <td className="px-gutter-lg py-gutter-md font-mono text-mono-sm text-light-secondary tabular-nums whitespace-nowrap">
                    {q.id}
                  </td>
                  <td className="px-gutter-lg py-gutter-md">
                    <p className="font-title text-title-md text-light-on-surface">
                      {q.company || 'Unnamed Customer'}
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant line-clamp-1">
                      {q.attention ? `Attn: ${q.attention}` : ''}{' '}
                      {q.scopeOfWork ? `· ${q.scopeOfWork}` : ''}
                    </p>
                  </td>
                  <td className="px-gutter-lg py-gutter-md font-mono text-mono-sm text-light-on-surface-variant tabular-nums whitespace-nowrap">
                    {q.date}
                  </td>
                  <td className="px-gutter-lg py-gutter-md font-body text-body-sm text-light-on-surface-variant whitespace-nowrap">
                    {q.statusLabel || q.status}
                  </td>
                  <td className="px-gutter-lg py-gutter-md font-mono text-mono-sm text-right tabular-nums">
                    {q.lines.length}
                  </td>
                  <td className="px-gutter-lg py-gutter-md font-mono text-mono-md text-light-primary text-right tabular-nums whitespace-nowrap">
                    {fmtAED(total)}
                  </td>
                  <td className="px-gutter-lg py-gutter-md text-right">
                    <div className="inline-flex items-center gap-gutter-sm">
                      <button
                        type="button"
                        onClick={() => onEditQuotation(q.id)}
                        className="px-gutter-md py-gutter-xs rounded border border-light-outline-variant font-label text-label-sm text-light-on-surface hover:bg-light-surface-container-low whitespace-nowrap cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          void onDownloadExcel(q);
                        }}
                        className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded border border-light-secondary/40 text-light-secondary font-label text-label-sm hover:bg-light-surface-container-low whitespace-nowrap cursor-pointer"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Excel</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDownloadPdf(q)}
                        className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container whitespace-nowrap cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>PDF</span>
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Quotations Cards */}
      <div className="md:hidden flex flex-col gap-gutter-md">
        {quotations.map((q) => {
          const total = calcQuotationTotals(q).grandTotal;
          return (
            <article
              key={q.id}
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-sm"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-mono-sm text-light-secondary tabular-nums">
                  {q.id}
                </span>
                <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                  {q.date}
                </span>
              </div>
              <h2 className="font-title text-title-md text-light-on-surface">
                {q.company || 'Unnamed Customer'}
              </h2>
              {q.scopeOfWork && (
                <p className="font-body text-body-sm text-light-on-surface-variant line-clamp-1">
                  {q.scopeOfWork}
                </p>
              )}
              <div className="flex items-center justify-between pt-gutter-sm border-t border-light-outline-variant">
                <span className="font-mono text-mono-md text-light-primary tabular-nums">
                  {fmtAED(total)}
                </span>
                <div className="flex items-center gap-gutter-xs">
                  <button
                    type="button"
                    onClick={() => onEditQuotation(q.id)}
                    className="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant font-label text-label-sm"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void onDownloadExcel(q);
                    }}
                    className="px-gutter-sm py-gutter-xs rounded border border-light-secondary/40 text-light-secondary font-label text-label-sm"
                  >
                    Excel
                  </button>
                  <button
                    type="button"
                    onClick={() => onDownloadPdf(q)}
                    className="px-gutter-sm py-gutter-xs rounded bg-light-primary text-light-on-primary font-label text-label-sm"
                  >
                    PDF
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
}
