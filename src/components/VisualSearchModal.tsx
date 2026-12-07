import { useState, type ChangeEvent, type DragEvent } from 'react';
import { AlertCircle, ImagePlus, Loader2, X } from 'lucide-react';
import type { Product } from '../data/catalog';
import { fmtAED } from '../data/quotations';
import { ProductImage } from './ProductImage';

interface VisualSearchResult {
  identifiedName: string;
  category: string;
  score: number;
  tags: string[];
  matchedSkus: string[];
  rationale: string;
}

interface VisualSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  onAddProduct: (sku: string) => void;
}

export function VisualSearchModal({
  isOpen,
  onClose,
  products,
  onAddProduct,
}: VisualSearchModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [result, setResult] = useState<VisualSearchResult | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  if (!isOpen) return null;

  const sampleProducts = products.filter((p) => p.image).slice(0, 3);
  const fallbackFirst = products[0];

  const activeResult: VisualSearchResult = result ?? {
    identifiedName: fallbackFirst?.name ?? 'Timber-Slatted Waste Bin',
    category: fallbackFirst?.category ?? 'Outdoor Waste Bins',
    score: 18.0,
    tags: ['galvanized steel', 'wpc slats', 'outdoor bin'],
    matchedSkus: fallbackFirst ? [fallbackFirst.sku] : [],
    rationale: 'Drop a product photo or test with a sample SKU below.',
  };

  const analyzeBase64 = async (imageBase64: string, mimeType: string) => {
    setLoading(true);
    setError(null);
    try {
      const resp = await fetch('/api/visual-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64, mimeType }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Failed to analyze image.');
      }
      setResult(data as VisualSearchResult);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to complete visual search.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please select a JPG, PNG, or WebP image file.');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError('Image exceeds the 8 MB limit.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      setPreviewUrl(dataUrl);
      analyzeBase64(dataUrl, file.type);
    };
    reader.onerror = () => {
      setError('Could not read the selected image file.');
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const handleDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const handleTestSample = async (product: Product) => {
    setLoading(true);
    setError(null);
    setPreviewUrl(product.image);
    try {
      const fetchResp = await fetch('/api/fetch-image-base64', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: product.image }),
      });
      const fetchData = await fetchResp.json();
      if (!fetchResp.ok) {
        throw new Error(fetchData.error || 'Could not load sample image.');
      }
      await analyzeBase64(fetchData.imageBase64, fetchData.mimeType);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to analyze sample photo.',
      );
      setLoading(false);
    }
  };

  const matchedProducts = activeResult.matchedSkus
    .map((sku) => products.find((p) => p.sku === sku))
    .filter((p): p is Product => Boolean(p));

  const displayMatches =
    matchedProducts.length > 0
      ? matchedProducts
      : fallbackFirst
        ? [fallbackFirst]
        : [];

  return (
    <div
      className="fixed inset-0 z-50 bg-light-primary/40 flex items-center justify-center p-gutter-lg sm:p-gutter-xl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="vs-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto p-gutter-xl flex flex-col gap-gutter-lg">
        <div className="flex items-start justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <h2
              id="vs-title"
              className="font-headline text-headline-md text-light-on-surface"
            >
              Visual Product Search
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Upload a site or product photo to match against all {products.length} catalog SKUs.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close visual search"
            className="inline-flex items-center justify-center w-9 h-9 rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <label
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-md bg-light-surface-container-low p-gutter-lg sm:p-gutter-xl flex flex-col items-center justify-center gap-gutter-sm cursor-pointer transition-colors duration-100 ${
            isDragging
              ? 'border-light-secondary bg-light-secondary-container/40'
              : 'border-light-outline-variant hover:border-light-secondary'
          }`}
        >
          {previewUrl ? (
            <div className="flex items-center gap-gutter-md">
              <img
                src={previewUrl}
                alt="Uploaded site preview"
                referrerPolicy="no-referrer"
                className="w-20 h-16 object-contain bg-white rounded border border-light-outline-variant p-1"
              />
              <div className="flex flex-col">
                <span className="font-title text-title-md text-light-on-surface">
                  Drop another photo or click to replace
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Supports JPG, PNG, WebP up to 8 MB
                </span>
              </div>
            </div>
          ) : (
            <>
              <ImagePlus
                className="w-8 h-8 text-light-secondary"
                aria-hidden="true"
              />
              <span className="font-title text-title-md text-light-on-surface text-center">
                Drop product photo or browse file
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Supports JPG, PNG, WebP up to 8 MB
              </span>
            </>
          )}
          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>

        {sampleProducts.length > 0 && (
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              Try sample photo:
            </span>
            {sampleProducts.map((sample) => (
              <button
                key={sample.sku}
                type="button"
                disabled={loading}
                onClick={() => handleTestSample(sample)}
                className="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface text-light-on-surface-variant hover:border-light-secondary hover:text-light-on-surface font-mono text-mono-sm transition-colors duration-100 cursor-pointer disabled:opacity-50"
              >
                {sample.sku}
              </button>
            ))}
          </div>
        )}

        {loading && (
          <div className="border border-light-outline-variant rounded-md p-gutter-lg bg-light-surface-container-low flex items-center gap-gutter-md">
            <Loader2
              className="w-5 h-5 text-light-secondary animate-spin shrink-0"
              aria-hidden="true"
            />
            <span className="font-body text-body-md text-light-on-surface">
              Analyzing photo against {products.length} Bluestream catalog SKUs...
            </span>
          </div>
        )}

        {error && !loading && (
          <div
            role="alert"
            className="border border-light-error bg-light-error-container text-light-on-error-container rounded-md p-gutter-md flex items-start gap-gutter-sm"
          >
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="flex flex-col gap-0.5">
              <span className="font-label text-label-lg">
                Visual search could not complete
              </span>
              <span className="font-body text-body-sm">{error}</span>
            </div>
          </div>
        )}

        {!loading && !error && displayMatches.length > 0 && (
          <div className="flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-lg text-light-on-surface">
                Identified: {activeResult.identifiedName} ({activeResult.category})
              </span>
              <span className="font-mono text-mono-sm text-success tabular-nums">
                Score {activeResult.score.toFixed(1)}
              </span>
            </div>

            {activeResult.tags.length > 0 && (
              <div className="flex flex-wrap gap-gutter-sm">
                {activeResult.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            <div className="flex flex-col gap-gutter-sm">
              {displayMatches.map((prod) => (
                <div
                  key={prod.sku}
                  className="border border-light-outline-variant rounded-md p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md"
                >
                  <div className="flex items-center gap-gutter-md min-w-0">
                    <ProductImage
                      src={prod.image}
                      alt={prod.name}
                      sku={prod.sku}
                      className="w-16 h-12 object-contain bg-white p-0.5 rounded shrink-0 border border-light-outline-variant"
                    />
                    <div className="flex flex-col min-w-0">
                      <div className="flex items-center gap-gutter-sm">
                        <span className="font-mono text-mono-sm text-light-secondary">
                          {prod.sku}
                        </span>
                        <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                          {fmtAED(prod.rate)}
                        </span>
                      </div>
                      <span className="font-title text-title-md text-light-on-surface line-clamp-1">
                        {prod.name}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onAddProduct(prod.sku);
                      onClose();
                    }}
                    className="px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container shrink-0 whitespace-nowrap cursor-pointer"
                  >
                    + Add to Quote
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
