import { useState, type ChangeEvent, type DragEvent } from 'react';
import { AlertCircle, CheckCircle2, FileSpreadsheet, Loader2, Upload, X } from 'lucide-react';
import type { PriceListMeta, Product } from '../data/catalog';

interface PriceListUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentMeta: PriceListMeta;
  onUploadSuccess: (payload: PriceListMeta & { items: Product[] }) => void;
}

export function PriceListUploadModal({
  isOpen,
  onClose,
  currentMeta,
  onUploadSuccess,
}: PriceListUploadModalProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  if (!isOpen) return null;

  const uploadFile = async (file: File) => {
    const lower = file.name.toLowerCase();
    if (
      !lower.endsWith('.pdf') &&
      !lower.endsWith('.xlsx') &&
      !lower.endsWith('.xls') &&
      !lower.endsWith('.csv')
    ) {
      setError('Please upload a .pdf, .xlsx, or .csv price list file.');
      return;
    }

    setUploading(true);
    setError(null);
    setSuccessInfo(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const resp = await fetch('/api/price-list/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Failed to import price list.');
      }

      onUploadSuccess(data);
      setSuccessInfo(
        `Imported ${data.itemCount} items with unique SKU codes from "${file.name}" (v${data.version}).`,
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to upload price list.',
      );
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) uploadFile(file);
  };

  const handleDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) uploadFile(file);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-light-primary/40 flex items-center justify-center p-gutter-lg sm:p-gutter-xl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-pl-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !uploading) onClose();
      }}
    >
      <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg max-w-xl w-full p-gutter-xl flex flex-col gap-gutter-lg">
        <div className="flex items-start justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <h2
              id="upload-pl-title"
              className="font-headline text-headline-md text-light-on-surface"
            >
              Upload Updated Price List
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Replace the active catalog whenever prices or products change. Unique item codes are assigned automatically.
            </p>
          </div>
          <button
            type="button"
            disabled={uploading}
            onClick={onClose}
            aria-label="Close upload dialog"
            className="inline-flex items-center justify-center w-9 h-9 rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low cursor-pointer shrink-0 disabled:opacity-50"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Active Price List Summary */}
        <div className="bg-light-surface-container-low border border-light-outline-variant rounded-md p-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm min-w-0">
            <FileSpreadsheet
              className="w-5 h-5 text-light-secondary shrink-0"
              aria-hidden="true"
            />
            <div className="flex flex-col min-w-0">
              <span className="font-label text-label-lg text-light-on-surface truncate">
                {currentMeta.sourceFileName}
              </span>
              <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                v{currentMeta.version} · {currentMeta.itemCount} items · Updated{' '}
                {currentMeta.updatedAt.slice(0, 10)}
              </span>
            </div>
          </div>
          <a
            href="/api/price-list/export/excel"
            className="font-label text-label-sm text-light-secondary hover:underline whitespace-nowrap"
          >
            Download Current Excel
          </a>
        </div>

        <label
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-md bg-light-surface-container-low p-gutter-xl flex flex-col items-center justify-center gap-gutter-sm cursor-pointer transition-colors duration-100 ${
            isDragging
              ? 'border-light-secondary bg-light-secondary-container/40'
              : 'border-light-outline-variant hover:border-light-secondary'
          }`}
        >
          <Upload className="w-8 h-8 text-light-secondary" aria-hidden="true" />
          <span className="font-title text-title-md text-light-on-surface text-center">
            Drop new price list file or click to browse
          </span>
          <span className="font-body text-body-sm text-light-on-surface-variant text-center">
            Supports PDF (.pdf), Excel (.xlsx), or CSV (.csv) up to 60 MB
          </span>
          <input
            type="file"
            accept=".pdf,.xlsx,.xls,.csv"
            disabled={uploading}
            onChange={handleFileChange}
            className="hidden"
          />
        </label>

        {uploading && (
          <div className="border border-light-outline-variant rounded-md p-gutter-md bg-light-surface-container-low flex items-center gap-gutter-md">
            <Loader2
              className="w-5 h-5 text-light-secondary animate-spin shrink-0"
              aria-hidden="true"
            />
            <span className="font-body text-body-md text-light-on-surface">
              Extracting items, photos, and generating unique SKU codes...
            </span>
          </div>
        )}

        {error && !uploading && (
          <div
            role="alert"
            className="border border-light-error bg-light-error-container text-light-on-error-container rounded-md p-gutter-md flex items-start gap-gutter-sm"
          >
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="flex flex-col gap-0.5">
              <span className="font-label text-label-lg">Import failed</span>
              <span className="font-body text-body-sm">{error}</span>
            </div>
          </div>
        )}

        {successInfo && !uploading && (
          <div className="border border-success bg-light-surface-container-low text-light-on-surface rounded-md p-gutter-md flex items-start justify-between gap-gutter-sm">
            <div className="flex items-start gap-gutter-sm">
              <CheckCircle2
                className="w-5 h-5 text-success shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-label-lg">
                  Price list updated
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  {successInfo}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-gutter-md py-gutter-xs rounded bg-light-primary text-light-on-primary font-label text-label-sm shrink-0 cursor-pointer"
            >
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
