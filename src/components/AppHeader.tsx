import { Camera, FileDown, Plus } from 'lucide-react';

export type ScreenId = 'catalog' | 'builder' | 'quotations';

interface AppHeaderProps {
  activeScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
  activeQuotationId: string;
  activeQuotationStatus: 'DRAFT' | 'SAVED';
  savedCount: number;
  onOpenVisualSearch: () => void;
  onDownloadActivePdf: () => void;
  onNewQuotation: () => void;
}

export function AppHeader({
  activeScreen,
  onNavigate,
  activeQuotationId,
  activeQuotationStatus,
  savedCount,
  onOpenVisualSearch,
  onDownloadActivePdf,
  onNewQuotation,
}: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-light-surface-container-lowest border-b border-light-outline-variant">
      {/* Desktop Header */}
      <div className="hidden md:flex max-w-[1360px] mx-auto px-gutter-xl h-16 items-center justify-between gap-gutter-lg">
        <button
          type="button"
          onClick={() => onNavigate('catalog')}
          className="flex items-center gap-gutter-md text-left cursor-pointer"
        >
          <div className="w-9 h-9 rounded bg-light-primary text-light-on-primary flex items-center justify-center font-headline text-title-md shrink-0">
            BS
          </div>
          <div className="flex flex-col">
            <span className="font-headline text-title-md text-light-on-surface leading-tight">
              Bluestream
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              Bluestream Environmental Technology LLC · Dubai, UAE
            </span>
          </div>
        </button>

        <nav aria-label="Primary" className="flex items-center gap-gutter-xs">
          <button
            type="button"
            onClick={() => onNavigate('catalog')}
            aria-current={activeScreen === 'catalog' ? 'page' : undefined}
            className={`px-gutter-md py-gutter-sm rounded font-label text-label-lg whitespace-nowrap shrink-0 transition-colors duration-100 cursor-pointer ${
              activeScreen === 'catalog'
                ? 'bg-light-secondary-container text-light-on-secondary-container'
                : 'text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface'
            }`}
          >
            Catalog
          </button>
          <button
            type="button"
            onClick={() => onNavigate('builder')}
            aria-current={activeScreen === 'builder' ? 'page' : undefined}
            className={`px-gutter-md py-gutter-sm rounded font-label text-label-lg whitespace-nowrap shrink-0 transition-colors duration-100 cursor-pointer ${
              activeScreen === 'builder'
                ? 'bg-light-secondary-container text-light-on-secondary-container'
                : 'text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface'
            }`}
          >
            Quotation Builder
          </button>
          <button
            type="button"
            onClick={() => onNavigate('quotations')}
            aria-current={activeScreen === 'quotations' ? 'page' : undefined}
            className={`px-gutter-md py-gutter-sm rounded font-label text-label-lg whitespace-nowrap shrink-0 transition-colors duration-100 cursor-pointer ${
              activeScreen === 'quotations'
                ? 'bg-light-secondary-container text-light-on-secondary-container'
                : 'text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface'
            }`}
          >
            Quotations
          </button>
        </nav>

        <div className="flex items-center gap-gutter-md shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('builder')}
            title="Open active quotation in builder"
            className="px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-low border border-light-outline-variant flex items-center gap-gutter-sm hover:border-light-secondary transition-colors duration-100 cursor-pointer"
          >
            <span className="font-label text-label-sm text-light-on-surface-variant">
              {activeQuotationStatus}
            </span>
            <span className="font-mono text-mono-sm text-light-primary tabular-nums">
              {activeQuotationId}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Header */}
      <div className="md:hidden">
        <div className="px-gutter-lg py-gutter-sm flex items-center justify-between gap-gutter-sm">
          <button
            type="button"
            onClick={() => onNavigate('catalog')}
            className="flex items-center gap-gutter-sm text-left"
          >
            <div className="w-8 h-8 rounded bg-light-primary text-light-on-primary flex items-center justify-center font-headline text-label-lg shrink-0">
              BS
            </div>
            <div className="flex flex-col">
              <span className="font-headline text-title-md text-light-on-surface leading-tight">
                Bluestream
              </span>
              <span className="font-mono text-mono-sm text-light-secondary tabular-nums">
                {activeScreen === 'quotations'
                  ? `${savedCount} Quotations`
                  : activeQuotationId}
              </span>
            </div>
          </button>

          {activeScreen === 'catalog' && (
            <button
              type="button"
              onClick={onOpenVisualSearch}
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-secondary text-light-on-secondary font-label text-label-lg whitespace-nowrap shrink-0"
            >
              <Camera className="w-[18px] h-[18px]" aria-hidden="true" />
              <span>Visual</span>
            </button>
          )}
          {activeScreen === 'builder' && (
            <button
              type="button"
              onClick={onDownloadActivePdf}
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-lg whitespace-nowrap shrink-0"
            >
              <FileDown className="w-[18px] h-[18px]" aria-hidden="true" />
              <span>PDF</span>
            </button>
          )}
          {activeScreen === 'quotations' && (
            <button
              type="button"
              onClick={onNewQuotation}
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-lg whitespace-nowrap shrink-0"
            >
              <Plus className="w-[18px] h-[18px]" aria-hidden="true" />
              <span>New</span>
            </button>
          )}
        </div>

        <nav
          aria-label="Primary Mobile"
          className="px-gutter-lg pb-gutter-sm flex items-center gap-gutter-xs overflow-x-auto"
        >
          <button
            type="button"
            onClick={() => onNavigate('catalog')}
            aria-current={activeScreen === 'catalog' ? 'page' : undefined}
            className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-lg shrink-0 whitespace-nowrap ${
              activeScreen === 'catalog'
                ? 'bg-light-primary text-light-on-primary'
                : 'bg-light-surface-container-low text-light-on-surface-variant'
            }`}
          >
            Catalog
          </button>
          <button
            type="button"
            onClick={() => onNavigate('builder')}
            aria-current={activeScreen === 'builder' ? 'page' : undefined}
            className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-lg shrink-0 whitespace-nowrap ${
              activeScreen === 'builder'
                ? 'bg-light-primary text-light-on-primary'
                : 'bg-light-surface-container-low text-light-on-surface-variant'
            }`}
          >
            Builder
          </button>
          <button
            type="button"
            onClick={() => onNavigate('quotations')}
            aria-current={activeScreen === 'quotations' ? 'page' : undefined}
            className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-lg shrink-0 whitespace-nowrap ${
              activeScreen === 'quotations'
                ? 'bg-light-primary text-light-on-primary'
                : 'bg-light-surface-container-low text-light-on-surface-variant'
            }`}
          >
            Quotations
          </button>
        </nav>
      </div>
    </header>
  );
}
