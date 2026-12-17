import { useState, useEffect, useCallback, useRef } from 'react';
import JSZip from 'jszip';
import {
  IconPresentation,
  IconChevronLeft,
  IconChevronRight,
  IconMaximize,
  IconMinimize,
  IconX,
  IconVolume,
  IconBrain,
  IconLayoutGrid,
  IconNotes,
  IconCheck,
  IconLayoutColumns,
} from '@tabler/icons-react';
import { speakNarration, stopNarration } from '../lib/audibleSuite';

export interface PptxSlide {
  slideNumber: number;
  title: string;
  bullets: string[];
  notes?: string;
  codeSnippet?: string;
}

interface PptxPresentationViewerProps {
  filename?: string;
  fileSizeBytes?: number;
  fileBlob?: Blob | ArrayBuffer | string;
  initialSlides?: PptxSlide[];
  activeSlideNumber?: number;
  onClose?: () => void;
  isModal?: boolean;
  onAskAi?: (slideContent: string) => void;
  onToggleDock?: () => void;
  isDocked?: boolean;
}

export const DEFAULT_DEMO_SLIDES: PptxSlide[] = [];

export function PptxPresentationViewer({
  filename = 'Lecture_Presentation_Slides.pptx',
  fileSizeBytes = 0,
  fileBlob,
  initialSlides,
  activeSlideNumber,
  onClose,
  isModal = true,
  onAskAi,
  onToggleDock,
  isDocked = false,
}: PptxPresentationViewerProps) {
  const [slides, setSlides] = useState<PptxSlide[]>(initialSlides || []);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showNotes, setShowNotes] = useState(true);
  const [showGrid, setShowGrid] = useState(false);
  const [isReadingAloud, setIsReadingAloud] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeSlideNumber && activeSlideNumber >= 1 && activeSlideNumber <= slides.length) {
      setCurrentSlideIndex(activeSlideNumber - 1);
    }
  }, [activeSlideNumber, slides.length]);

  // Parse real PPTX ZIP file if provided, resetting cleanly on source change
  useEffect(() => {
    if (!fileBlob) {
      setSlides(initialSlides || []);
      setCurrentSlideIndex(0);
      setParseError(null);
      setIsLoading(false);
      return;
    }

    let isMounted = true;
    setIsLoading(true);
    setParseError(null);
    setSlides(initialSlides || []);
    setCurrentSlideIndex(0);

    async function parsePptx(blobOrData: Blob | ArrayBuffer | string) {
      try {
        let arrayBuffer: ArrayBuffer;
        if (typeof blobOrData === 'string') {
          const res = await fetch(blobOrData);
          if (!res.ok) throw new Error(`Unable to load slide archive (${res.status})`);
          arrayBuffer = await res.arrayBuffer();
        } else if (blobOrData instanceof Blob) {
          arrayBuffer = await blobOrData.arrayBuffer();
        } else {
          arrayBuffer = blobOrData;
        }

        const isLegacyPpt = filename.toLowerCase().endsWith('.ppt');
        let zip: JSZip;
        try {
          zip = await JSZip.loadAsync(arrayBuffer);
        } catch {
          if (isLegacyPpt) {
            throw new Error('Legacy binary .ppt files are not OOXML slide packages. Convert to .pptx to preview inline.');
          }
          throw new Error('Could not unpack presentation archive (.pptx). The file may be encrypted or incomplete.');
        }

        const slideFiles = Object.keys(zip.files)
          .filter((f) => /^ppt\/slides\/slide\d+\.xml$/i.test(f))
          .sort((a, b) => {
            const numA = parseInt(a.match(/\d+/)![0], 10);
            const numB = parseInt(b.match(/\d+/)![0], 10);
            return numA - numB;
          });

        if (slideFiles.length === 0) {
          if (isMounted) setSlides([]);
          return;
        }

        const parsed: PptxSlide[] = [];
        const parser = new DOMParser();

        for (let i = 0; i < slideFiles.length; i++) {
          const slideFileName = slideFiles[i];
          if (!slideFileName || !zip.files[slideFileName]) continue;
          const xmlContent = await zip.files[slideFileName]!.async('string');
          const doc = parser.parseFromString(xmlContent, 'application/xml');

          // Group table rows neatly as pipe-delimited lines, otherwise read paragraphs
          const rows = Array.from(doc.getElementsByTagNameNS('*', 'tr'));
          const tableParagraphs = new Set<Element>();
          const tableLines: string[] = [];
          for (const row of rows) {
            const cells = Array.from(row.getElementsByTagNameNS('*', 'tc'));
            const cellTexts = cells
              .map((cell) => {
                const cellPs = Array.from(cell.getElementsByTagNameNS('*', 'p'));
                cellPs.forEach((p) => tableParagraphs.add(p));
                return cellPs
                  .map((p) =>
                    Array.from(p.getElementsByTagNameNS('*', 't'))
                      .map((t) => t.textContent || '')
                      .join('')
                      .trim()
                  )
                  .filter(Boolean)
                  .join(' ');
              })
              .filter(Boolean);
            if (cellTexts.length > 0) {
              tableLines.push(cellTexts.join(' | '));
            }
          }

          const paragraphs = Array.from(doc.getElementsByTagNameNS('*', 'p'));
          let slideTitle = `Slide ${i + 1}`;
          let hasExplicitTitle = false;
          const bullets: string[] = [];

          for (const p of paragraphs) {
            if (tableParagraphs.has(p)) continue;
            const text = Array.from(p.getElementsByTagNameNS('*', 't'))
              .map((t) => t.textContent || '')
              .join('')
              .trim();
            if (!text) continue;

            if (!hasExplicitTitle && text.length < 140) {
              slideTitle = text;
              hasExplicitTitle = true;
            } else if (text !== slideTitle) {
              bullets.push(text);
            }
          }

          for (const tl of tableLines) {
            bullets.push(tl);
          }

          // Match exact notesSlide relationship or ordinal fallback
          let notes: string | undefined;
          const slideNum = slideFileName.match(/slide(\d+)\.xml/i)?.[1] || String(i + 1);
          const notesFileName = `ppt/notesSlides/notesSlide${slideNum}.xml`;
          if (zip.files[notesFileName]) {
            const notesXml = await zip.files[notesFileName]!.async('string');
            const notesDoc = parser.parseFromString(notesXml, 'application/xml');
            const notesTexts = Array.from(notesDoc.getElementsByTagNameNS('*', 't'))
              .map((t) => t.textContent || '')
              .join(' ')
              .replace(/\s+\d+$/, '')
              .trim();
            if (notesTexts) notes = notesTexts;
          }

          parsed.push({
            slideNumber: i + 1,
            title: slideTitle,
            bullets: bullets.length > 0 ? bullets : ['(Visual / diagram slide — no extracted bullet text)'],
            notes,
          });
        }

        if (isMounted) {
          setSlides(parsed);
          setCurrentSlideIndex(0);
        }
      } catch (err) {
        if (isMounted) {
          setSlides([]);
          setParseError(err instanceof Error ? err.message : 'Unable to parse presentation slides.');
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    parsePptx(fileBlob);

    return () => {
      isMounted = false;
      stopNarration();
    };
  }, [fileBlob, initialSlides, filename]);

  const activeSlide = slides.length > 0 ? (slides[currentSlideIndex] || slides[0] || null) : null;

  const goToNext = useCallback(() => {
    if (slides.length === 0) return;
    setCurrentSlideIndex((idx) => Math.min(slides.length - 1, idx + 1));
    stopNarration();
    setIsReadingAloud(false);
  }, [slides.length]);

  const goToPrev = useCallback(() => {
    if (slides.length === 0) return;
    setCurrentSlideIndex((idx) => Math.max(0, idx - 1));
    stopNarration();
    setIsReadingAloud(false);
  }, [slides.length]);

  // Scoped keyboard navigation: avoids hijacking typing or docked video shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }

      if (e.key === 'Escape') {
        if (isFullscreen) {
          setIsFullscreen(false);
          return;
        }
        if (isModal && onClose) {
          onClose();
        }
        return;
      }

      const isFocusedInsideStage = stageRef.current?.contains(document.activeElement);
      if (!isModal && !isFullscreen && !isFocusedInsideStage) {
        return;
      }

      if (e.key === 'ArrowRight' || e.key === 'PageDown' || (e.key === ' ' && tag !== 'BUTTON')) {
        e.preventDefault();
        goToNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        goToPrev();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [goToNext, goToPrev, isFullscreen, isModal, onClose]);

  const handleReadAloud = () => {
    if (!activeSlide) return;
    if (isReadingAloud) {
      stopNarration();
      setIsReadingAloud(false);
      return;
    }

    const textToRead = `${activeSlide.title}. ${activeSlide.bullets.join('. ')}. ${activeSlide.notes ? `Speaker notes: ${activeSlide.notes}` : ''}`;
    setIsReadingAloud(true);
    speakNarration(textToRead, {
      rate: 1.0,
      onEnd: () => setIsReadingAloud(false),
    });
  };

  const handleAskAi = () => {
    if (!onAskAi || !activeSlide) return;
    const slideSummary = `SLIDE ${activeSlide.slideNumber}: "${activeSlide.title}"\nKEY BULLETS:\n${activeSlide.bullets.map((b) => `- ${b}`).join('\n')}\n${activeSlide.notes ? `SPEAKER NOTES: ${activeSlide.notes}` : ''}`;
    onAskAi(slideSummary);
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const containerClasses = isFullscreen
    ? 'fixed inset-0 z-50 bg-[var(--cn-bg)] text-[var(--cn-text-primary)] flex flex-col'
    : isModal
    ? 'fixed inset-3 sm:inset-8 z-50 rounded-2xl bg-[var(--cn-surface)] text-[var(--cn-text-primary)] border border-[var(--cn-border)] shadow-2xl flex flex-col overflow-hidden backdrop-blur-xl'
    : 'w-full h-full rounded-none bg-[var(--cn-surface)] text-[var(--cn-text-primary)] border-0 flex flex-col overflow-hidden shadow-none';

  return (
    <div
      ref={stageRef}
      tabIndex={-1}
      role={isModal || isFullscreen ? 'dialog' : undefined}
      aria-modal={isModal || isFullscreen ? true : undefined}
      aria-label={`Presentation viewer: ${filename}`}
      className={`${containerClasses} focus:outline-none`}
    >
      {/* Top Header Bar */}
      <header className="min-h-14 px-3.5 sm:px-5 py-2 border-b border-[var(--cn-border)] bg-[var(--cn-surface-subtle)] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="w-8 h-8 rounded-lg bg-[var(--cn-primary-tint)] text-[var(--cn-primary)] flex items-center justify-center shrink-0">
            <IconPresentation size={18} />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-xs font-semibold tracking-wide text-[var(--cn-text-primary)] truncate">
              {filename}
            </h2>
            <p className="text-[11px] text-[var(--cn-text-muted)] truncate font-mono">
              Slide Deck • {slides.length} Slides{fileSizeBytes > 0 ? ` • ${(fileSizeBytes / (1024 * 1024)).toFixed(1)} MB` : ''}{isLoading ? ' • Parsing...' : ''}
            </p>
          </div>
        </div>

        {/* Header Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          {activeSlide && (
            <button
              type="button"
              onClick={handleReadAloud}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                isReadingAloud
                  ? 'bg-[var(--cn-success-tint)] text-[var(--cn-success)] border border-[var(--cn-success)]/40 font-semibold'
                  : 'text-[var(--cn-text-secondary)] hover:text-[var(--cn-text-primary)] hover:bg-[var(--cn-surface-hover)] border border-[var(--cn-border)]'
              }`}
              title="Read Current Slide Aloud"
              aria-label="Read Current Slide Aloud"
            >
              <IconVolume size={14} className={isReadingAloud ? 'animate-pulse' : ''} />
              {!isDocked && <span className="hidden sm:inline">{isReadingAloud ? 'Speaking...' : 'Listen'}</span>}
            </button>
          )}

          {onAskAi && activeSlide && (
            <button
              type="button"
              onClick={handleAskAi}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[var(--cn-primary)] text-[var(--cn-primary-text)] hover:bg-[var(--cn-primary-hover)] transition-colors shadow-xs cursor-pointer"
              title="Explain This Slide with AI Study Buddy"
              aria-label="Ask AI about this slide"
            >
              <IconBrain size={14} />
              {!isDocked && <span className="hidden sm:inline">Ask AI</span>}
            </button>
          )}

          {slides.length > 1 && (
            <button
              type="button"
              onClick={() => setShowGrid(!showGrid)}
              className={`p-2 rounded-lg text-xs border border-[var(--cn-border)] transition-colors cursor-pointer ${
                showGrid ? 'bg-[var(--cn-primary-tint)] text-[var(--cn-primary)] border-[var(--cn-primary)]/40' : 'text-[var(--cn-text-secondary)] hover:text-[var(--cn-text-primary)] hover:bg-[var(--cn-surface-hover)]'
              }`}
              title="Grid Overview"
              aria-label="Toggle slide grid overview"
            >
              <IconLayoutGrid size={15} />
            </button>
          )}

          {activeSlide && (
            <button
              type="button"
              onClick={() => setShowNotes(!showNotes)}
              className={`p-2 rounded-lg text-xs border border-[var(--cn-border)] transition-colors cursor-pointer ${
                showNotes ? 'bg-[var(--cn-primary-tint)] text-[var(--cn-primary)] border-[var(--cn-primary)]/40' : 'text-[var(--cn-text-secondary)] hover:text-[var(--cn-text-primary)] hover:bg-[var(--cn-surface-hover)]'
              }`}
              title="Toggle Presenter Notes"
              aria-label="Toggle speaker notes"
            >
              <IconNotes size={15} />
            </button>
          )}

          {onToggleDock && (
            <button
              type="button"
              onClick={onToggleDock}
              className={`p-2 rounded-lg text-xs border border-[var(--cn-border)] transition-colors cursor-pointer hidden lg:inline-flex ${
                isDocked
                  ? 'bg-[var(--cn-primary-tint)] text-[var(--cn-primary)] border-[var(--cn-primary)]/40 font-bold'
                  : 'text-[var(--cn-text-secondary)] hover:text-[var(--cn-text-primary)] hover:bg-[var(--cn-surface-hover)]'
              }`}
              title={isDocked ? 'Expand to Full Screen Modal' : 'Dock Side-by-Side (Split Workbench)'}
              aria-label={isDocked ? 'Expand presentation to modal' : 'Dock presentation side-by-side'}
            >
              <IconLayoutColumns size={15} />
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-2 rounded-lg text-xs text-[var(--cn-text-secondary)] hover:text-[var(--cn-text-primary)] hover:bg-[var(--cn-surface-hover)] border border-[var(--cn-border)] transition-colors cursor-pointer"
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Slideshow'}
            aria-label={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Slideshow'}
          >
            {isFullscreen ? <IconMinimize size={15} /> : <IconMaximize size={15} />}
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-xs text-[var(--cn-text-secondary)] hover:text-[var(--cn-danger)] hover:bg-[var(--cn-danger-tint)] border border-[var(--cn-border)] transition-colors cursor-pointer"
              title="Close Presentation (Esc)"
              aria-label="Close Presentation"
            >
              <IconX size={16} />
            </button>
          )}
        </div>
      </header>

      {/* Main Presentation Stage */}
      <div className="flex-1 flex overflow-hidden relative min-h-0">
        {!activeSlide || slides.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-8 text-center bg-[var(--cn-bg)]">
            <div className="w-16 h-16 rounded-2xl bg-[var(--cn-surface)] border border-[var(--cn-border)] flex items-center justify-center text-[var(--cn-text-muted)] mb-4 shadow-sm">
              <IconPresentation size={32} />
            </div>
            <h3 className="text-base font-semibold text-[var(--cn-text-primary)] mb-1">
              {isLoading ? 'Parsing Presentation Slides...' : parseError ? 'Unable to Render Slide Deck' : 'No Presentation Slides Available'}
            </h3>
            <p className="text-xs text-[var(--cn-text-secondary)] max-w-sm leading-relaxed">
              {isLoading
                ? 'Decompressing slide packages and parsing OOXML contents...'
                : parseError
                ? parseError
                : 'No OOXML slide files were found for this lesson. Upload a .pptx presentation in Course Studio or import an archive containing .pptx slides.'}
            </p>
          </div>
        ) : (
          <>
            {/* Left Slide Thumbnails Rail (Hidden when docked or in grid mode so slides stay spacious) */}
            {!showGrid && !isDocked && (
              <aside className="w-48 sm:w-56 border-r border-[var(--cn-border)] bg-[var(--cn-surface-subtle)]/70 overflow-y-auto p-3 space-y-2.5 shrink-0 hidden md:block">
                <div className="text-[11px] uppercase font-bold tracking-wider text-[var(--cn-text-muted)] px-1 mb-2">
                  Slides ({slides.length})
                </div>
                {slides.map((slide, idx) => {
                  const isSelected = idx === currentSlideIndex;
                  return (
                    <button
                      type="button"
                      key={slide.slideNumber}
                      onClick={() => {
                        setCurrentSlideIndex(idx);
                        stopNarration();
                        setIsReadingAloud(false);
                      }}
                      className={`w-full text-left p-2.5 rounded-xl border transition-all duration-150 cursor-pointer ${
                        isSelected
                          ? 'border-[var(--cn-primary)] bg-[var(--cn-primary-tint)] shadow-sm ring-1 ring-[var(--cn-primary)]/30'
                          : 'border-[var(--cn-border)] bg-[var(--cn-surface)] hover:bg-[var(--cn-surface-hover)]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] text-[var(--cn-text-muted)] mb-1">
                        <span className="font-mono font-bold">#{slide.slideNumber}</span>
                        {slide.notes && <IconNotes size={11} className="text-[var(--cn-warning)]" />}
                      </div>
                      <h3 className="text-xs font-semibold text-[var(--cn-text-primary)] line-clamp-2 leading-tight">
                        {slide.title}
                      </h3>
                    </button>
                  );
                })}
              </aside>
            )}

            {/* Center Presentation Viewport */}
            {showGrid ? (
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 bg-[var(--cn-bg)] content-start">
                {slides.map((slide, idx) => (
                  <button
                    type="button"
                    key={slide.slideNumber}
                    onClick={() => {
                      setCurrentSlideIndex(idx);
                      setShowGrid(false);
                    }}
                    className={`aspect-video p-4 rounded-xl border text-left bg-[var(--cn-surface)] hover:border-[var(--cn-primary)] transition-all cursor-pointer flex flex-col justify-between shadow-sm group ${
                      idx === currentSlideIndex ? 'border-[var(--cn-primary)] ring-1 ring-[var(--cn-primary)]/40' : 'border-[var(--cn-border)]'
                    }`}
                  >
                    <div>
                      <div className="text-[11px] font-mono text-[var(--cn-text-muted)] mb-1">Slide {slide.slideNumber}</div>
                      <h3 className="text-xs font-bold text-[var(--cn-text-primary)] group-hover:text-[var(--cn-primary)] line-clamp-2">
                        {slide.title}
                      </h3>
                      <p className="text-[11px] text-[var(--cn-text-secondary)] mt-2 line-clamp-3">
                        {slide.bullets[0]}
                      </p>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-[var(--cn-text-muted)] pt-2 border-t border-[var(--cn-border)] w-full">
                      <span>{slide.bullets.length} items</span>
                      {slide.notes && <span className="text-[var(--cn-warning)] font-mono">Notes attached</span>}
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              /* Single Slide Presentation Canvas */
              <div className="flex-1 flex flex-col overflow-y-auto p-3 sm:p-6 items-center justify-start sm:justify-center bg-[var(--cn-bg)]">
                <div className="w-full max-w-4xl min-h-[280px] sm:aspect-video rounded-2xl border border-[var(--cn-border)] bg-[var(--cn-surface)] shadow-xl p-5 sm:p-8 flex flex-col justify-between relative overflow-y-auto select-text">
                  {/* Slide Header */}
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--cn-text-muted)] uppercase font-mono tracking-wider mb-2.5">
                      <span className="truncate">{filename}</span>
                      <span className="px-2 py-0.5 rounded-full bg-[var(--cn-primary-tint)] border border-[var(--cn-border)] font-bold text-[var(--cn-primary)] shrink-0">
                        Slide {activeSlide.slideNumber} / {slides.length}
                      </span>
                    </div>
                    <h3 className="text-lg sm:text-2xl font-bold tracking-tight text-[var(--cn-text-primary)] border-b border-[var(--cn-border)] pb-3 text-balance">
                      {activeSlide.title}
                    </h3>
                  </div>

                  {/* Slide Body Bullets */}
                  <div className="my-auto py-4 space-y-2.5">
                    {activeSlide.bullets.map((bullet, bIdx) => (
                      <div key={bIdx} className="flex items-start gap-2.5">
                        <span className="w-2 h-2 rounded-full bg-[var(--cn-primary)] mt-2 shrink-0" />
                        <p className="text-sm sm:text-base text-[var(--cn-text-secondary)] leading-relaxed font-normal">
                          {bullet}
                        </p>
                      </div>
                    ))}

                    {activeSlide.codeSnippet && (
                      <div className="mt-4 rounded-xl border border-[var(--cn-border)] bg-[var(--cn-surface-subtle)] p-3 font-mono text-xs text-[var(--cn-text-primary)] relative group">
                        <button
                          type="button"
                          onClick={() => handleCopyCode(activeSlide.codeSnippet!)}
                          className="absolute top-2 right-2 px-2 py-1 rounded bg-[var(--cn-surface)] text-[var(--cn-text-secondary)] hover:text-[var(--cn-text-primary)] text-[11px] border border-[var(--cn-border)] flex items-center gap-1 cursor-pointer"
                        >
                          {copiedCode ? <IconCheck size={12} className="text-[var(--cn-success)]" /> : null}
                          <span>{copiedCode ? 'Copied' : 'Copy Code'}</span>
                        </button>
                        <pre className="overflow-x-auto whitespace-pre-wrap">{activeSlide.codeSnippet}</pre>
                      </div>
                    )}
                  </div>

                  {/* Slide Footer */}
                  <div className="flex items-center justify-between text-[11px] text-[var(--cn-text-muted)] pt-3 border-t border-[var(--cn-border)] shrink-0">
                    <span>CourseNest Slide Deck Reader</span>
                    <span className="font-mono">Page {activeSlide.slideNumber}</span>
                  </div>
                </div>

                {/* Expandable Presenter Notes Drawer */}
                {showNotes && activeSlide.notes && (
                  <div className="w-full max-w-4xl mt-3 p-4 rounded-xl border border-[var(--cn-warning)]/30 bg-[var(--cn-warning-tint)] text-[var(--cn-text-primary)] text-xs shrink-0">
                    <div className="flex items-center gap-2 font-semibold uppercase tracking-wider text-[11px] text-[var(--cn-warning)] mb-1">
                      <IconNotes size={13} />
                      <span>Speaker Notes</span>
                    </div>
                    <p className="leading-relaxed whitespace-pre-wrap text-[var(--cn-text-secondary)]">{activeSlide.notes}</p>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Bottom Sticky Presentation Control Bar */}
      <footer className="h-14 px-4 sm:px-6 border-t border-[var(--cn-border)] bg-[var(--cn-surface-subtle)] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={goToPrev}
            disabled={!activeSlide || currentSlideIndex === 0}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-[var(--cn-border)] text-xs font-semibold text-[var(--cn-text-secondary)] hover:text-[var(--cn-text-primary)] hover:bg-[var(--cn-surface-hover)] disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <IconChevronLeft size={16} />
            {!isDocked && <span className="hidden sm:inline">Previous</span>}
          </button>

          <span className="text-xs font-mono text-[var(--cn-text-secondary)] whitespace-nowrap tabular-nums">
            {activeSlide ? currentSlideIndex + 1 : 0} / {slides.length}
          </span>

          <button
            type="button"
            onClick={goToNext}
            disabled={!activeSlide || currentSlideIndex === slides.length - 1}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-[var(--cn-primary)] hover:bg-[var(--cn-primary-hover)] text-xs font-semibold text-[var(--cn-primary-text)] disabled:opacity-30 disabled:pointer-events-none transition-colors shadow-xs cursor-pointer"
          >
            {!isDocked && <span className="hidden sm:inline">Next</span>}
            <IconChevronRight size={16} />
          </button>
        </div>

        {!isDocked && (
          <div className="text-[11px] text-[var(--cn-text-muted)] hidden md:block">
            Use <kbd className="px-1.5 py-0.5 rounded bg-[var(--cn-surface)] border border-[var(--cn-border)] text-[var(--cn-text-secondary)]">Space</kbd> or <kbd className="px-1.5 py-0.5 rounded bg-[var(--cn-surface)] border border-[var(--cn-border)] text-[var(--cn-text-secondary)]">Arrows</kbd> to advance
          </div>
        )}
      </footer>
    </div>
  );
}
