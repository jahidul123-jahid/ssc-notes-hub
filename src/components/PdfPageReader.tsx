import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { AlertTriangle, Loader2, ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

interface Props {
  url: string;
  onFallbackDownload?: () => void;
}

/**
 * Renders a PDF directly into the page with PDF.js.
 * Works on phones (Android Chrome cannot show PDFs inside an <iframe>).
 * Pages are drawn lazily as they scroll into view.
 */
export const PdfPageReader: React.FC<Props> = ({ url, onFallbackDownload }) => {
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    setDoc(null);
    setError('');
    setProgress(0);
    const task = pdfjsLib.getDocument({ url, withCredentials: false });
    task.onProgress = (p: { loaded: number; total: number }) => {
      if (p.total) setProgress(Math.round((p.loaded / p.total) * 100));
    };
    task.promise
      .then(d => {
        if (!cancelled) setDoc(d);
      })
      .catch(err => {
        console.warn('PDF load failed', err);
        if (!cancelled) setError('This note could not be opened here.');
      });
    return () => {
      cancelled = true;
      task.destroy();
    };
  }, [url]);

  if (error) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-3 bg-slate-100 p-6 text-center">
        <AlertTriangle className="w-8 h-8 text-amber-500" />
        <p className="text-sm font-semibold text-primaryText">{error}</p>
        {onFallbackDownload && (
          <button
            type="button"
            onClick={onFallbackDownload}
            className="px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold cursor-pointer"
          >
            Download the PDF instead
          </button>
        )}
      </div>
    );
  }

  if (!doc) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-2 bg-slate-100 text-secondaryText">
        <Loader2 className="w-8 h-8 animate-spin text-brand-600" />
        <p className="text-xs font-semibold">Loading note{progress ? ` ${progress}%` : '...'}</p>
      </div>
    );
  }

  const changeZoom = (next: number) => setZoom(Math.min(3, Math.max(1, Math.round(next * 4) / 4)));

  // Track which page is in view for the page counter
  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const pages = el.querySelectorAll<HTMLElement>('[data-page]');
    const mid = el.scrollTop + el.clientHeight / 3;
    let current = 1;
    pages.forEach(p => {
      if (p.offsetTop <= mid) current = Number(p.dataset.page);
    });
    setCurrentPage(current);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-slate-200 relative">
      <div
        ref={scrollRef}
        onScroll={onScroll}
        className="flex-1 overflow-auto px-2 py-3 sm:px-4"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        <div className="mx-auto space-y-3" style={{ width: zoom === 1 ? undefined : `${zoom * 100}%`, maxWidth: zoom === 1 ? '48rem' : 'none' }}>
          {Array.from({ length: doc.numPages }, (_, i) => (
            <PdfPage key={`${zoom}-${i}`} doc={doc} pageNumber={i + 1} total={doc.numPages} />
          ))}
        </div>
      </div>

      {/* Floating zoom + page controls */}
      <div className="absolute right-3 bottom-3 flex items-center gap-1 bg-slate-900/85 text-white rounded-full px-1.5 py-1 shadow-lg">
        <button type="button" aria-label="Zoom out" onClick={() => changeZoom(zoom - 0.5)} disabled={zoom <= 1} className="p-2 rounded-full hover:bg-white/15 disabled:opacity-40 cursor-pointer">
          <ZoomOut className="w-4 h-4" />
        </button>
        <span className="text-[11px] font-semibold w-10 text-center">{Math.round(zoom * 100)}%</span>
        <button type="button" aria-label="Zoom in" onClick={() => changeZoom(zoom + 0.5)} disabled={zoom >= 3} className="p-2 rounded-full hover:bg-white/15 disabled:opacity-40 cursor-pointer">
          <ZoomIn className="w-4 h-4" />
        </button>
        {zoom !== 1 && (
          <button type="button" aria-label="Fit to width" onClick={() => setZoom(1)} className="p-2 rounded-full hover:bg-white/15 cursor-pointer">
            <Maximize2 className="w-4 h-4" />
          </button>
        )}
        <span className="text-[11px] font-semibold px-2 border-l border-white/20">{currentPage} / {doc.numPages}</span>
      </div>
    </div>
  );
};

const PdfPage: React.FC<{ doc: PDFDocumentProxy; pageNumber: number; total: number }> = ({ doc, pageNumber, total }) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [visible, setVisible] = useState(pageNumber <= 2);
  const [ratio, setRatio] = useState(1.414); // A4 height/width until measured
  const [rendered, setRendered] = useState(false);

  // Start rendering when the page comes near the viewport
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || visible) return;
    const io = new IntersectionObserver(
      entries => {
        if (entries.some(e => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: '600px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    let renderTask: { cancel: () => void; promise: Promise<void> } | null = null;
    (async () => {
      const page = await doc.getPage(pageNumber);
      if (cancelled || !canvasRef.current || !wrapRef.current) return;
      const base = page.getViewport({ scale: 1 });
      setRatio(base.height / base.width);
      const cssWidth = wrapRef.current.clientWidth || 360;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const viewport = page.getViewport({ scale: (cssWidth / base.width) * dpr });
      const canvas = canvasRef.current;
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      renderTask = page.render({ canvasContext: ctx, viewport });
      try {
        await renderTask.promise;
        if (!cancelled) setRendered(true);
      } catch {
        // cancelled
      }
    })();
    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [visible, doc, pageNumber]);

  return (
    <div ref={wrapRef} data-page={pageNumber} className="relative bg-white shadow rounded-sm overflow-hidden">
      <canvas
        ref={canvasRef}
        className="block w-full h-auto"
        style={{ aspectRatio: rendered ? undefined : `1 / ${ratio}` }}
        aria-label={`Page ${pageNumber} of ${total}`}
      />
      {!rendered && (
        <div className="absolute inset-0 flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-slate-300" />
        </div>
      )}
      <span className="absolute bottom-1.5 right-2 text-[10px] font-semibold text-slate-500 bg-white/80 px-1.5 rounded">
        {pageNumber} / {total}
      </span>
    </div>
  );
};

export default PdfPageReader;
