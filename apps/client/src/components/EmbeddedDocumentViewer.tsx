import { useState, useMemo, useEffect } from 'react';
import { getSavedReadingPage, saveReadingPage } from '../lib/courseStore';
import {
  IconFileText,
  IconZoomIn,
  IconZoomOut,
  IconRotate,
  IconDownload,
  IconMaximize,
  IconMinimize,
  IconX,
  IconSearch,
  IconChevronLeft,
  IconChevronRight,
  IconColumns,
  IconList,
  IconBrain,
  IconBooks,
  IconLayoutColumns,
  IconExternalLink,
} from '@tabler/icons-react';

interface EmbeddedDocumentViewerProps {
  filename: string;
  fileSizeBytes?: number;
  description?: string;
  contentSnippet?: string;
  fileUrl?: string;
  courseId?: string;
  lessonId?: string;
  onClose?: () => void;
  isModal?: boolean;
  onAskAi?: (pageText: string) => void;
  onToggleDock?: () => void;
  isDocked?: boolean;
}

interface DocumentPage {
  pageNumber: number;
  chapterTitle: string;
  content: string;
  subsections: string[];
}

export function EmbeddedDocumentViewer({
  filename,
  fileSizeBytes = 2400000,
  description = 'Course Lecture Handout & Slide Deck',
  contentSnippet,
  fileUrl,
  courseId = '',
  lessonId = '',
  onClose,
  isModal = true,
  onAskAi,
  onToggleDock,
  isDocked = false,
}: EmbeddedDocumentViewerProps) {
  const isNativePdf = Boolean(fileUrl && (filename.toLowerCase().endsWith('.pdf') || !filename.includes('.')));
  const isEpub = Boolean(fileUrl && filename.toLowerCase().endsWith('.epub'));
  const isHandoutReader = !isNativePdf && !isEpub;

  // Navigation & Zoom State (used in text handout mode)
  const [currentPage, setCurrentPage] = useState(() => {
    if (lessonId) {
      return getSavedReadingPage(lessonId, courseId);
    }
    return 1;
  });
  const [zoomLevel, setZoomLevel] = useState(100);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [viewSpread, setViewSpread] = useState<'single' | 'spread'>('single');
  const [showOutline, setShowOutline] = useState(false);
  const [activeTab, setActiveTab] = useState<'reader' | 'search'>('reader');
  const [searchQuery, setSearchQuery] = useState('');

  // Handle Escape cleanly for both standalone & LessonPlayer modal modes
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (isFullscreen) {
        setIsFullscreen(false);
        return;
      }
      if (isModal && onClose) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullscreen, isModal, onClose]);

  // Build handout pages from real contentSnippet when present, or study outline fallback when absent
  const pages: DocumentPage[] = useMemo(() => {
    if (contentSnippet && contentSnippet.trim().length > 0) {
      const trimmed = contentSnippet.trim();
      const blocks = trimmed.split(/\n{2,}/).filter(Boolean);
      const chunked: DocumentPage[] = [];
      let buffer = '';
      let pageNum = 1;

      for (const blk of blocks) {
        if ((buffer + '\n\n' + blk).length > 1600 && buffer.length > 0) {
          chunked.push({
            pageNumber: pageNum,
            chapterTitle: pageNum === 1 ? '1. Lecture Handout' : `Section ${pageNum}`,
            content: buffer.trim(),
            subsections: [`Page ${pageNum}`],
          });
          pageNum++;
          buffer = blk;
        } else {
          buffer = buffer ? `${buffer}\n\n${blk}` : blk;
        }
      }

      if (buffer.trim()) {
        chunked.push({
          pageNumber: pageNum,
          chapterTitle: pageNum === 1 ? '1. Lecture Handout' : `Section ${pageNum}`,
          content: buffer.trim(),
          subsections: [`Page ${pageNum}`],
        });
      }

      return chunked.length > 0
        ? chunked
        : [
            {
              pageNumber: 1,
              chapterTitle: '1. Course Handout',
              content: trimmed,
              subsections: ['Overview'],
            },
          ];
    }

    return [
      {
        pageNumber: 1,
        chapterTitle: '1. Course Handout & Key Takeaways',
        content: `COURSE MATERIAL: ${filename}\nModule Overview & Learning Objectives\n\nWelcome to this learning unit. This handout companion accompanies the video lecture.\n\nKey Objectives:\n- Review fundamental ideas presented in the lecture\n- Connect practical examples to broader course goals\n- Record personal insights inside Lesson Notes as you study`,
        subsections: ['1.1 Overview', '1.2 Learning Objectives', '1.3 Study Notes'],
      },
      {
        pageNumber: 2,
        chapterTitle: '2. Core Concepts & Active Recall',
        content: `SECTION 2: CORE CONCEPTS & STUDY STRATEGY\n\nReinforce core material through active recall and worked practice.\n\nKey Principles:\n- Structured Study: Break complex topics into focused study blocks.\n- Active Recall: Summarize key definitions without looking back.\n- Spaced Repetition: Revisit flashcards and tricky questions periodically.\n- Applied Practice: Connect concepts to real code or projects.`,
        subsections: ['2.1 Structured Study', '2.2 Active Recall', '2.3 Practice'],
      },
    ];
  }, [contentSnippet, filename]);

  const totalPages = pages.length;
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const activePage: DocumentPage = pages[safePage - 1] ?? pages[0]!;
  const secondPage = viewSpread === 'spread' && safePage < totalPages ? pages[safePage] : null;

  useEffect(() => {
    if (isHandoutReader && lessonId && safePage > 0) {
      saveReadingPage(lessonId, safePage, courseId, totalPages);
    }
  }, [isHandoutReader, safePage, lessonId, courseId, totalPages]);

  const handleZoom = (delta: number) => {
    setZoomLevel((prev) => Math.min(225, Math.max(50, prev + delta)));
  };

  const resetZoom = () => setZoomLevel(100);

  const nextPage = () => {
    const step = viewSpread === 'spread' ? 2 : 1;
    setCurrentPage((p) => Math.min(totalPages, p + step));
  };

  const prevPage = () => {
    const step = viewSpread === 'spread' ? 2 : 1;
    setCurrentPage((p) => Math.max(1, p - step));
  };

  const jumpToPage = (num: number) => {
    if (num >= 1 && num <= totalPages) {
      setCurrentPage(num);
    }
  };

  const handleDownload = () => {
    if (fileUrl) {
      const a = document.createElement('a');
      a.href = fileUrl;
      a.download = filename;
      a.click();
      return;
    }
    const fullText = pages.map((p) => `=== PAGE ${p.pageNumber}: ${p.chapterTitle} ===\n\n${p.content}\n`).join('\n\n');
    const blob = new Blob([fullText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename.endsWith('.pdf') ? `${filename}.txt` : filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    return pages.filter((p) => p.content.toLowerCase().includes(q) || p.chapterTitle.toLowerCase().includes(q));
  }, [searchQuery, pages]);

  const containerClasses = isModal
    ? 'fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-2 sm:p-4 md:p-6'
    : 'w-full h-full flex flex-col bg-[var(--cn-surface)] overflow-hidden';

  const innerClasses = isModal
    ? `bg-[var(--cn-surface)] border border-[var(--cn-border)] rounded-2xl w-full flex flex-col shadow-2xl overflow-hidden transition-[width,height,border-radius] duration-200 ease-out ${
        isFullscreen ? 'h-screen max-w-none rounded-none' : 'max-w-6xl h-[92vh]'
      }`
    : 'flex flex-col h-full w-full min-h-0';

  return (
    <div
      className={containerClasses}
      role={isModal ? 'dialog' : undefined}
      aria-modal={isModal ? true : undefined}
      aria-label={`Document viewer: ${filename}`}
    >
      <div className={innerClasses}>
        {/* Responsive Document Reader Toolbar */}
        <div className="min-h-14 px-3 sm:px-4 py-2 border-b border-[var(--cn-border)] bg-[var(--cn-surface)] flex items-center justify-between gap-2 shrink-0 select-none">
          {/* Document Title & Handout Outline Toggle */}
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            {isHandoutReader && (
              <button
                type="button"
                onClick={() => setShowOutline(!showOutline)}
                className={`p-1.5 rounded-lg border text-xs font-mono transition-colors shrink-0 cursor-pointer ${
                  showOutline
                    ? 'bg-[var(--cn-primary-tint)] text-[var(--cn-primary)] border-[var(--cn-primary)]/40'
                    : 'border-[var(--cn-border)] text-[var(--cn-text-secondary)] hover:bg-[var(--cn-surface-subtle)]'
                }`}
                title="Table of Contents Outline"
                aria-label="Toggle document outline"
              >
                <IconList size={16} />
              </button>
            )}

            <div className="w-7 h-7 rounded-lg bg-[var(--cn-primary-tint)] text-[var(--cn-primary)] flex items-center justify-center shrink-0">
              <IconFileText size={16} />
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="font-bold text-xs md:text-sm text-[var(--cn-text-primary)] truncate">
                {filename}
              </h3>
              <p className="text-[11px] font-mono text-[var(--cn-text-muted)] truncate">
                {isNativePdf ? 'Embedded PDF Reader' : isEpub ? 'EPUB Archive Reader' : 'Course Handout Reader'}
                {fileSizeBytes > 0 ? ` • ${(fileSizeBytes / 1024 / 1024).toFixed(1)} MB` : ''}
                {!isDocked && description ? ` • ${description}` : ''}
              </p>
            </div>
          </div>

          {/* Pagination Controls (handout reader only; native PDF viewer uses built-in controls) */}
          {isHandoutReader && (
            <div className="flex items-center gap-1 bg-[var(--cn-bg)] px-1.5 py-1 rounded-lg border border-[var(--cn-border)] text-xs font-mono shrink-0">
              <button
                type="button"
                onClick={prevPage}
                disabled={safePage <= 1}
                className="p-1 rounded text-[var(--cn-text-secondary)] hover:text-[var(--cn-text-primary)] disabled:opacity-30 cursor-pointer"
                title="Previous Page"
                aria-label="Previous Page"
              >
                <IconChevronLeft size={15} />
              </button>

              <div className="flex items-center gap-1 text-[11px] font-semibold text-[var(--cn-text-primary)] px-1 tabular-nums">
                <span>{safePage}</span>
                {viewSpread === 'spread' && secondPage && <span>-{secondPage.pageNumber}</span>}
                <span className="text-[var(--cn-text-muted)]">/ {totalPages}</span>
              </div>

              <button
                type="button"
                onClick={nextPage}
                disabled={safePage >= totalPages}
                className="p-1 rounded text-[var(--cn-text-secondary)] hover:text-[var(--cn-text-primary)] disabled:opacity-30 cursor-pointer"
                title="Next Page"
                aria-label="Next Page"
              >
                <IconChevronRight size={15} />
              </button>
            </div>
          )}

          {/* Action & Mode Toolbar */}
          <div className="flex items-center gap-1.5 shrink-0">
            {isHandoutReader && !isDocked && (
              <>
                <button
                  type="button"
                  onClick={() => setViewSpread(viewSpread === 'single' ? 'spread' : 'single')}
                  className={`p-1.5 rounded-lg border text-xs transition-colors hidden md:flex items-center gap-1 font-mono cursor-pointer ${
                    viewSpread === 'spread'
                      ? 'bg-[var(--cn-primary-tint)] text-[var(--cn-primary)] border-[var(--cn-primary)]/40 font-bold'
                      : 'border-[var(--cn-border)] text-[var(--cn-text-secondary)] hover:bg-[var(--cn-surface-subtle)]'
                  }`}
                  title="Toggle Two-Page Book Spread View"
                >
                  <IconColumns size={14} />
                  <span className="text-[11px]">{viewSpread === 'spread' ? '2-Up' : '1-Up'}</span>
                </button>

                <div className="hidden lg:flex items-center gap-1 bg-[var(--cn-bg)] px-2 py-1 rounded-lg border border-[var(--cn-border)] text-xs font-mono">
                  <button
                    type="button"
                    onClick={() => handleZoom(-15)}
                    className="p-0.5 hover:text-[var(--cn-primary)] text-[var(--cn-text-secondary)] cursor-pointer"
                    title="Zoom Out"
                    aria-label="Zoom Out"
                  >
                    <IconZoomOut size={14} />
                  </button>
                  <span className="text-[11px] font-semibold text-[var(--cn-text-primary)] w-10 text-center">
                    {zoomLevel}%
                  </span>
                  <button
                    type="button"
                    onClick={() => handleZoom(15)}
                    className="p-0.5 hover:text-[var(--cn-primary)] text-[var(--cn-text-secondary)] cursor-pointer"
                    title="Zoom In"
                    aria-label="Zoom In"
                  >
                    <IconZoomIn size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={resetZoom}
                    className="p-0.5 hover:text-[var(--cn-primary)] text-[var(--cn-text-muted)] pl-1 cursor-pointer"
                    title="Reset Zoom to 100%"
                    aria-label="Reset Zoom"
                  >
                    <IconRotate size={12} />
                  </button>
                </div>
              </>
            )}

            {isHandoutReader && (
              <button
                type="button"
                onClick={() => setActiveTab(activeTab === 'search' ? 'reader' : 'search')}
                className={`p-1.5 rounded-lg border text-xs font-mono transition-colors cursor-pointer ${
                  activeTab === 'search'
                    ? 'bg-[var(--cn-primary-tint)] text-[var(--cn-primary)] border-[var(--cn-primary)]/40 font-bold'
                    : 'border-[var(--cn-border)] text-[var(--cn-text-secondary)] hover:bg-[var(--cn-surface-subtle)]'
                }`}
                title="Search in Document"
                aria-label="Search in document"
              >
                <IconSearch size={15} />
              </button>
            )}

            {onAskAi && (
              <button
                type="button"
                onClick={() =>
                  onAskAi(
                    isNativePdf
                      ? contentSnippet || `Help me study key concepts and answer questions about the PDF document "${filename}".`
                      : activePage.content
                  )
                }
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--cn-primary)]/40 bg-[var(--cn-primary-tint)] text-[var(--cn-primary)] text-xs font-mono font-semibold hover:bg-[var(--cn-primary)] hover:text-[var(--cn-primary-text)] transition-[background-color,color,transform] duration-150 ease-out active:scale-95 shadow-xs cursor-pointer"
                title="Ask Reading Companion about this document"
                aria-label="Ask AI about this document"
              >
                <IconBrain size={14} />
                {!isDocked && <span className="hidden sm:inline">Ask AI</span>}
              </button>
            )}

            {isNativePdf && fileUrl && (
              <a
                href={fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-1.5 rounded-lg border border-[var(--cn-border)] text-[var(--cn-text-secondary)] hover:bg-[var(--cn-surface-subtle)] hover:text-[var(--cn-text-primary)] transition-colors hidden sm:inline-flex"
                title="Open PDF in Separate Tab"
                aria-label="Open PDF in separate tab"
              >
                <IconExternalLink size={15} />
              </a>
            )}

            <button
              type="button"
              onClick={handleDownload}
              className="p-1.5 rounded-lg border border-[var(--cn-border)] text-[var(--cn-text-secondary)] hover:bg-[var(--cn-surface-subtle)] hover:text-[var(--cn-text-primary)] transition-colors cursor-pointer"
              title="Save Document to Local Disk"
              aria-label="Download Document"
            >
              <IconDownload size={15} />
            </button>

            {onToggleDock && (
              <button
                type="button"
                onClick={onToggleDock}
                className={`p-1.5 rounded-lg border border-[var(--cn-border)] transition-colors cursor-pointer hidden lg:inline-flex ${
                  isDocked
                    ? 'bg-[var(--cn-primary-tint)] text-[var(--cn-primary)] border-[var(--cn-primary)]/40 font-bold'
                    : 'text-[var(--cn-text-secondary)] hover:text-[var(--cn-text-primary)] hover:bg-[var(--cn-surface-subtle)]'
                }`}
                title={isDocked ? 'Expand to Full Screen Modal' : 'Dock Side-by-Side (Split Workbench)'}
                aria-label={isDocked ? 'Expand document viewer to modal' : 'Dock document viewer side-by-side'}
              >
                <IconLayoutColumns size={15} />
              </button>
            )}

            {isModal && (
              <button
                type="button"
                onClick={() => setIsFullscreen(!isFullscreen)}
                className="p-1.5 rounded-lg border border-[var(--cn-border)] text-[var(--cn-text-secondary)] hover:bg-[var(--cn-surface-subtle)] hover:text-[var(--cn-text-primary)] transition-colors hidden sm:inline-flex cursor-pointer"
                title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen Presentation Mode'}
                aria-label={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Reader'}
              >
                {isFullscreen ? <IconMinimize size={15} /> : <IconMaximize size={15} />}
              </button>
            )}

            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg bg-[var(--cn-surface-subtle)] hover:bg-[var(--cn-danger-tint)] text-[var(--cn-text-secondary)] hover:text-[var(--cn-danger)] transition-colors border border-[var(--cn-border)] cursor-pointer"
                title="Close Document Reader (Esc)"
                aria-label="Close Document Reader"
              >
                <IconX size={16} />
              </button>
            )}
          </div>
        </div>

        {/* Reader Workspace */}
        <div className="flex-1 flex overflow-hidden relative min-h-0">
          {/* Left Table of Contents Outline Drawer */}
          {isHandoutReader && showOutline && (
            <div className="w-64 border-r border-[var(--cn-border)] bg-[var(--cn-surface)] flex flex-col shrink-0 select-none animate-in slide-in-from-left duration-150">
              <div className="p-3 border-b border-[var(--cn-border)] flex items-center justify-between">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--cn-text-muted)]">
                  Document Outline
                </span>
                <span className="text-[11px] font-mono text-[var(--cn-primary)]">{totalPages} Pages</span>
              </div>
              <div className="flex-1 overflow-y-auto p-2 space-y-1">
                {pages.map((p) => (
                  <button
                    type="button"
                    key={p.pageNumber}
                    onClick={() => jumpToPage(p.pageNumber)}
                    className={`w-full text-left p-2 rounded-lg text-xs transition-[background-color,color,border-color,transform] duration-150 ease-out active:scale-[0.99] cursor-pointer ${
                      safePage === p.pageNumber
                        ? 'bg-[var(--cn-primary-tint)] text-[var(--cn-primary)] font-bold border border-[var(--cn-primary)]/30'
                        : 'text-[var(--cn-text-secondary)] hover:bg-[var(--cn-surface-subtle)] hover:text-[var(--cn-text-primary)]'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] px-1 rounded bg-[var(--cn-bg)] text-[var(--cn-text-muted)]">
                        {p.pageNumber}
                      </span>
                      <span className="truncate">{p.chapterTitle}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Center Document Canvas */}
          <div className={`flex-1 overflow-y-auto bg-[var(--cn-bg)] flex ${isNativePdf ? 'p-2 sm:p-4 flex-col min-h-0' : 'p-4 md:p-8 justify-center items-start'}`}>
            {isNativePdf ? (
              <iframe
                src={fileUrl}
                title={filename}
                className="w-full flex-1 min-h-0 rounded-xl border border-[var(--cn-border)] bg-white"
              />
            ) : isEpub ? (
              <div className="w-full max-w-xl p-8 rounded-2xl bg-[var(--cn-surface)] border border-[var(--cn-border)] text-center space-y-4 my-auto">
                <div className="w-14 h-14 rounded-2xl bg-[var(--cn-primary-tint)] text-[var(--cn-primary)] mx-auto flex items-center justify-center">
                  <IconBooks size={28} />
                </div>
                <div>
                  <h4 className="font-bold text-base text-[var(--cn-text-primary)]">{filename}</h4>
                  <p className="text-xs text-[var(--cn-text-muted)] font-mono mt-1">
                    EPUB eBook Handout • Stored safely offline in media vault
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="px-5 py-2.5 rounded-xl bg-[var(--cn-primary)] text-[var(--cn-primary-text)] text-xs font-mono font-semibold hover:bg-[var(--cn-primary-hover)] transition-[background-color,transform] duration-150 ease-out active:scale-95 shadow-sm cursor-pointer"
                >
                  Export EPUB File
                </button>
              </div>
            ) : (
              <div
                className="flex gap-6 justify-center w-full transition-[transform] duration-150 ease-out"
                style={{ transform: `scale(${zoomLevel / 100})`, transformOrigin: 'top center' }}
              >
                {/* Page 1 Canvas */}
                <div className="w-full max-w-2xl bg-[var(--cn-surface)] border border-[var(--cn-border)] rounded-xl p-6 sm:p-10 shadow-xl space-y-6 select-text card-tactile">
                  <div className="flex items-center justify-between pb-4 border-b border-[var(--cn-border)] text-xs font-mono text-[var(--cn-text-muted)]">
                    <span className="font-bold text-[var(--cn-primary)]">{activePage.chapterTitle}</span>
                    <span>PAGE {activePage.pageNumber} OF {totalPages}</span>
                  </div>

                  <div className="text-sm text-[var(--cn-text-primary)] leading-relaxed whitespace-pre-wrap font-sans">
                    {activePage.content}
                  </div>

                  <div className="pt-6 border-t border-[var(--cn-border)] space-y-2">
                    <h4 className="text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--cn-text-muted)]">
                      Module Checkpoints
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {activePage.subsections.map((sub, i) => (
                        <span key={i} className="px-2.5 py-1 rounded-md text-[11px] font-mono bg-[var(--cn-surface-subtle)] text-[var(--cn-text-secondary)] border border-[var(--cn-border)]">
                          {sub}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Second Page Canvas for Two-Page Spread */}
                {viewSpread === 'spread' && secondPage && (
                  <div className="w-full max-w-2xl bg-[var(--cn-surface)] border border-[var(--cn-border)] rounded-xl p-6 sm:p-10 shadow-xl space-y-6 select-text card-tactile hidden md:block">
                    <div className="flex items-center justify-between pb-4 border-b border-[var(--cn-border)] text-xs font-mono text-[var(--cn-text-muted)]">
                      <span className="font-bold text-[var(--cn-primary)]">{secondPage.chapterTitle}</span>
                      <span>PAGE {secondPage.pageNumber} OF {totalPages}</span>
                    </div>

                    <div className="text-sm text-[var(--cn-text-primary)] leading-relaxed whitespace-pre-wrap font-sans">
                      {secondPage.content}
                    </div>

                    <div className="pt-6 border-t border-[var(--cn-border)] space-y-2">
                      <h4 className="text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--cn-text-muted)]">
                        Module Checkpoints
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {secondPage.subsections.map((sub, i) => (
                          <span key={i} className="px-2.5 py-1 rounded-md text-[11px] font-mono bg-[var(--cn-surface-subtle)] text-[var(--cn-text-secondary)] border border-[var(--cn-border)]">
                            {sub}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Search / Annotation Panel (Handout Mode) */}
          {isHandoutReader && activeTab === 'search' && (
            <div className="w-72 border-l border-[var(--cn-border)] bg-[var(--cn-surface)] flex flex-col shrink-0 select-none animate-in slide-in-from-right duration-150">
              <div className="p-3 border-b border-[var(--cn-border)] flex items-center justify-between">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--cn-text-muted)]">
                  Search In Document
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab('reader')}
                  className="p-1 text-xs text-[var(--cn-text-muted)] hover:text-[var(--cn-text-primary)] cursor-pointer"
                  aria-label="Close search panel"
                >
                  <IconX size={14} />
                </button>
              </div>

              <div className="p-3 border-b border-[var(--cn-border)]">
                <div className="relative">
                  <IconSearch size={14} className="absolute left-2.5 top-2.5 text-[var(--cn-text-muted)]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search keywords..."
                    className="w-full bg-[var(--cn-bg)] border border-[var(--cn-border)] rounded-lg pl-8 pr-3 py-1.5 text-xs text-[var(--cn-text-primary)] focus:outline-hidden focus:border-[var(--cn-primary)] font-mono"
                  />
                </div>
                {searchQuery.trim() && (
                  <p className="text-[11px] font-mono text-[var(--cn-text-muted)] pt-1.5">
                    Found {searchResults.length} page matches
                  </p>
                )}
              </div>

              <div className="flex-1 overflow-y-auto p-2 space-y-2">
                {searchResults.map((r) => (
                  <button
                    type="button"
                    key={r.pageNumber}
                    onClick={() => jumpToPage(r.pageNumber)}
                    className="w-full text-left p-2.5 rounded-lg border border-[var(--cn-border)] bg-[var(--cn-bg)] hover:border-[var(--cn-primary)]/50 transition-colors space-y-1 cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <span className="font-bold text-[var(--cn-primary)]">PAGE {r.pageNumber}</span>
                      <span className="text-[var(--cn-text-muted)] truncate max-w-[120px]">{r.chapterTitle}</span>
                    </div>
                    <p className="text-[11px] text-[var(--cn-text-secondary)] line-clamp-2">
                      {r.content}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
