import { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTheme } from '../lib/themeManager';
import { useStorageConfig, toggleMountStatus } from '../lib/storageConfig';
import { runSharedReconciliation } from '../lib/courseStore';
import {
  IconMinus,
  IconSquare,
  IconCopy,
  IconX,
  IconDeviceFloppy,
  IconCircleCheck,
  IconAlertTriangle,
  IconPalette,
  IconSun,
  IconMoon,
  IconSearch,
  IconMenu2,
  IconPlayerPause,
} from '@tabler/icons-react';
import { APP_VERSION } from '@coursenest/config';
import { BrandLogo } from './BrandLogo';
import { NotificationDropdown } from './NotificationDropdown';
import { ThemeBackdropPattern } from './ThemeBackdropPattern';
import { usePlayback, togglePlaybackPlayPause } from '../lib/playbackStore';

interface AppTitleBarProps {
  onOpenThemeModal?: () => void;
  onToggleMobileMenu?: () => void;
}

function TitleBarCenterControl({ onTriggerSearch }: { onTriggerSearch: () => void }) {
  const { playback } = usePlayback();
  const navigate = useNavigate();

  if (playback && playback.isPlaying) {
    return (
      <div className="flex items-center gap-1.5 px-2.5 h-7 rounded-full bg-[var(--cn-primary-tint)] border border-[var(--cn-primary)]/40 text-[var(--cn-primary)] text-[11px] font-mono cn-window-no-drag shadow-xs animate-in fade-in relative z-10 max-w-[200px] sm:max-w-xs">
        <button
          type="button"
          onClick={() => navigate(`/course/${playback.courseId}/lesson/${playback.lessonId}`)}
          className="flex items-center gap-2 min-w-0 cursor-pointer hover:opacity-85 transition-opacity"
          title={`Now Playing: ${playback.lessonTitle} (${playback.courseTitle}). Click to jump to lesson.`}
        >
          <span className="flex items-end gap-0.5 h-3 shrink-0" aria-hidden="true">
            <span className="w-0.5 bg-[var(--cn-primary)] rounded-full animate-pulse h-2" />
            <span className="w-0.5 bg-[var(--cn-primary)] rounded-full animate-pulse h-3 [animation-delay:150ms]" />
            <span className="w-0.5 bg-[var(--cn-primary)] rounded-full animate-pulse h-1.5 [animation-delay:300ms]" />
          </span>
          <span className="font-semibold truncate max-w-24 sm:max-w-44">
            {playback.lessonTitle}
          </span>
        </button>
        <button
          type="button"
          onClick={togglePlaybackPlayPause}
          className="p-1 rounded-full hover:bg-[var(--cn-primary)]/15 active:scale-95 shrink-0 cursor-pointer"
          title="Pause playback"
          aria-label="Pause playback"
        >
          <IconPlayerPause size={12} />
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onTriggerSearch}
      className="hidden lg:flex items-center gap-2.5 px-3 h-7 rounded-lg bg-[var(--cn-surface-subtle)]/80 hover:bg-[var(--cn-surface-hover)] border border-[var(--cn-border)] hover:border-[var(--cn-border-highlight)] text-[11px] text-[var(--cn-text-secondary)] hover:text-[var(--cn-text-primary)] cn-window-no-drag transition-colors cursor-pointer relative z-10 max-w-64"
      title="Search courses (Ctrl+K)"
      aria-label="Search courses (Ctrl+K)"
    >
      <IconSearch size={13} className="text-[var(--cn-text-muted)] shrink-0" />
      <span className="truncate">Search courses…</span>
      <kbd className="px-1.5 py-0.2 rounded bg-[var(--cn-surface)] border border-[var(--cn-border)] text-[11px] font-mono text-[var(--cn-text-muted)] leading-tight">
        Ctrl+K
      </kbd>
    </button>
  );
}

export function AppTitleBar({ onOpenThemeModal, onToggleMobileMenu }: AppTitleBarProps) {
  const { isDark, toggleColorMode } = useTheme();
  const { config: storageConfig } = useStorageConfig();
  const location = useLocation();
  const navigate = useNavigate();

  const [isMaximized, setIsMaximized] = useState(false);
  const [isElectron, setIsElectron] = useState(false);
  const [isRechecking, setIsRechecking] = useState(false);

  const handleQuickSearch = useCallback(() => {
    if (!location.pathname.startsWith('/library')) {
      navigate('/library');
    }
    setTimeout(() => {
      const searchInput = document.querySelector<HTMLInputElement>(
        '#library-search-input, input[placeholder*="Search courses"]'
      );
      searchInput?.focus();
    }, 80);
  }, [location.pathname, navigate]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        handleQuickSearch();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleQuickSearch]);

  useEffect(() => {
    const electron = (window as any).electron || (window as any).__ELECTRON__;
    if (electron?.windowControls) {
      setIsElectron(true);
      electron.windowControls.isMaximized().then(setIsMaximized).catch(() => {});
      const unsubscribe = electron.windowControls.onMaximizedChanged((max: boolean) => {
        setIsMaximized(max);
      });
      return unsubscribe;
    }
  }, []);

  const handleMinimize = () => {
    const electron = (window as any).electron || (window as any).__ELECTRON__;
    electron?.windowControls?.minimize();
  };

  const handleMaximize = () => {
    const electron = (window as any).electron || (window as any).__ELECTRON__;
    electron?.windowControls?.maximize().then(setIsMaximized);
  };

  const handleClose = () => {
    const electron = (window as any).electron || (window as any).__ELECTRON__;
    electron?.windowControls?.close();
  };

  const toggleQuickDark = () => {
    toggleColorMode();
  };

  const handleReconnectStorage = async () => {
    setIsRechecking(true);
    const electron = (window as any).electron || (window as any).__ELECTRON__;
    try {
      if (electron?.storage) {
        const reconciled = await runSharedReconciliation();
        const hasAvailableExternal = reconciled.some(
          (c) => c.storageTier === 'external' && !c.isExternalMissing,
        );

        if (storageConfig.externalMountPath && electron.storage.checkVolumeAccess) {
          const res = await electron.storage.checkVolumeAccess(storageConfig.externalMountPath);
          const mounted = Boolean(res.isMounted || hasAvailableExternal);
          if (mounted !== storageConfig.isMounted) {
            toggleMountStatus(mounted);
          }
        } else if (hasAvailableExternal !== storageConfig.isMounted) {
          toggleMountStatus(hasAvailableExternal);
        }
      } else {
        await runSharedReconciliation();
      }
    } catch {
      if (storageConfig.isMounted) {
        toggleMountStatus(false);
      }
    } finally {
      setTimeout(() => setIsRechecking(false), 400);
    }
  };

  const getPageTitle = () => {
    const p = location.pathname;
    if (p === '/') return 'Overview';
    if (p.startsWith('/library')) return 'My Courses';
    if (p.startsWith('/import')) return 'Import Materials';
    if (p.startsWith('/studio')) return 'Course Studio';
    if (p.startsWith('/settings')) return 'Settings';
    if (p.startsWith('/logs')) return 'System Logs';
    if (p.includes('/lesson/')) return 'Lesson Player';
    if (p.startsWith('/course/')) return 'Course Curriculum';
    if (p.startsWith('/landing') || p.startsWith('/welcome')) return 'Welcome';
    return 'Workspace';
  };

  const mountLabel = storageConfig.externalMountPath
    ? storageConfig.externalMountPath.split(/[/\\]/).filter(Boolean).pop() || 'Removable HDD'
    : 'External Volume';

  return (
    <header className="h-11 shrink-0 bg-[var(--cn-surface)] border-b border-[var(--cn-border)] flex items-center justify-between gap-3 px-3.5 select-none text-xs text-[var(--cn-text-secondary)] font-sans relative z-50 transition-colors">
      {/* Theme Backdrop Pattern clipped cleanly without clipping NotificationDropdown */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        <ThemeBackdropPattern
          className="absolute inset-0 pointer-events-none z-0 overflow-hidden select-none"
          opacityClassName="opacity-[0.06]"
          idPrefix="navbar"
        />
      </div>

      {/* Left: Mobile Menu + Brand Identity + Page Context */}
      <div className="flex items-center gap-2 min-w-0 cn-window-drag flex-1 relative z-10">
        {onToggleMobileMenu && (
          <button
            type="button"
            onClick={onToggleMobileMenu}
            className="md:hidden w-8 h-8 flex items-center justify-center rounded-md text-[var(--cn-text-secondary)] hover:text-[var(--cn-text-primary)] hover:bg-[var(--cn-surface-hover)] transition-colors cn-window-no-drag cursor-pointer shrink-0 -ml-1"
            title="Open navigation menu"
            aria-label="Open navigation menu"
          >
            <IconMenu2 size={17} />
          </button>
        )}

        <button
          type="button"
          onClick={() => navigate('/')}
          className="flex items-center gap-2 cn-window-no-drag cursor-pointer shrink-0 rounded-md py-0.5 pr-1 hover:opacity-90 transition-opacity"
          aria-label="Go to CourseNest Overview"
        >
          <BrandLogo size="sm" showBadge={false} showText />
          <span className="px-1.5 py-0.2 rounded text-[11px] font-mono font-semibold bg-[var(--cn-surface-subtle)] border border-[var(--cn-border)] text-[var(--cn-primary)]">
            v{APP_VERSION}
          </span>
        </button>

        <span className="text-[var(--cn-border-highlight)] hidden sm:inline">/</span>
        <span className="truncate font-medium text-[var(--cn-text-secondary)] text-xs max-w-44 sm:max-w-64 hidden sm:inline">
          {getPageTitle()}
        </span>
      </div>

      {/* Center: Draggable Search Command or Active Playback Pill */}
      <TitleBarCenterControl onTriggerSearch={handleQuickSearch} />

      {/* Right: Storage Status + Tools + Window Controls */}
      <div className="flex items-center gap-1.5 shrink-0 cn-window-no-drag relative z-10 flex-1 justify-end">
        {/* Storage State Pill */}
        <button
          type="button"
          onClick={handleReconnectStorage}
          title={
            storageConfig.volumeType === 'external'
              ? storageConfig.isMounted
                ? `Removable Drive Connected: ${storageConfig.externalMountPath}`
                : 'Removable Drive Disconnected. Click to re-check connection.'
              : 'Internal Storage (Always Persistent)'
          }
          className={`flex items-center gap-1.5 px-2.5 h-7 rounded-full text-[11px] font-mono border transition-all cursor-pointer ${
            storageConfig.volumeType === 'external'
              ? storageConfig.isMounted
                ? 'bg-[var(--cn-primary-tint)] text-[var(--cn-primary)] border-[var(--cn-primary)]/40 hover:bg-[var(--cn-primary-tint)]/80'
                : 'bg-[var(--cn-warning-tint)] text-[var(--cn-warning)] border-[var(--cn-warning)]/40 animate-pulse hover:bg-[var(--cn-warning-tint)]/80'
              : 'bg-[var(--cn-surface-subtle)] text-[var(--cn-text-secondary)] border-[var(--cn-border)] hover:bg-[var(--cn-surface-hover)] hover:text-[var(--cn-text-primary)]'
          }`}
        >
          {storageConfig.volumeType === 'external' ? (
            storageConfig.isMounted ? (
              <>
                <IconDeviceFloppy size={13} className="text-[var(--cn-primary)] shrink-0" />
                <span className="hidden sm:inline truncate max-w-28">{isRechecking ? 'Checking...' : mountLabel}</span>
              </>
            ) : (
              <>
                <IconAlertTriangle size={13} className="text-[var(--cn-warning)] shrink-0" />
                <span className="hidden sm:inline">{isRechecking ? 'Detecting...' : 'HDD Offline'}</span>
              </>
            )
          ) : (
            <>
              <IconCircleCheck size={13} className="text-[var(--cn-success)] shrink-0" />
              <span className="hidden sm:inline">Internal Storage</span>
            </>
          )}
        </button>

        {/* Quick Search (shown on compact widths where center pill hides) */}
        <button
          type="button"
          onClick={handleQuickSearch}
          title="Search courses (Ctrl+K)"
          aria-label="Search courses"
          className="lg:hidden w-8 h-8 flex items-center justify-center rounded-md text-[var(--cn-text-secondary)] hover:text-[var(--cn-text-primary)] hover:bg-[var(--cn-surface-hover)] transition-colors cursor-pointer"
        >
          <IconSearch size={15} />
        </button>

        {/* Notification Center */}
        <NotificationDropdown compact />

        {/* Theme Studio Trigger */}
        {onOpenThemeModal && (
          <button
            type="button"
            onClick={onOpenThemeModal}
            title="Theme & Aesthetic Studio"
            aria-label="Theme Studio"
            className="w-8 h-8 flex items-center justify-center rounded-md text-[var(--cn-text-secondary)] hover:text-[var(--cn-text-primary)] hover:bg-[var(--cn-surface-hover)] transition-colors cursor-pointer"
          >
            <IconPalette size={15} />
          </button>
        )}

        {/* Quick Day/Night Toggle (preserves active theme) */}
        <button
          type="button"
          onClick={toggleQuickDark}
          title={isDark ? 'Switch to light mode for current theme' : 'Switch to dark mode for current theme'}
          aria-label="Toggle theme mode"
          className="w-8 h-8 flex items-center justify-center rounded-md text-[var(--cn-text-secondary)] hover:text-[var(--cn-text-primary)] hover:bg-[var(--cn-surface-hover)] transition-colors cursor-pointer"
        >
          {isDark ? <IconSun size={15} /> : <IconMoon size={15} />}
        </button>

        {/* Native-grade Window Controls for Electron (Linux, Windows, macOS) */}
        {isElectron && (
          <div className="flex items-center ml-1 border-l border-[var(--cn-border)] pl-1 -mr-2">
            <button
              type="button"
              onClick={handleMinimize}
              title="Minimize window"
              aria-label="Minimize"
              className="w-8 h-8 flex items-center justify-center text-[var(--cn-text-secondary)] hover:text-[var(--cn-text-primary)] hover:bg-[var(--cn-surface-hover)] transition-colors cursor-pointer"
            >
              <IconMinus size={13} strokeWidth={2} />
            </button>
            <button
              type="button"
              onClick={handleMaximize}
              title={isMaximized ? 'Restore window' : 'Maximize window'}
              aria-label="Maximize"
              className="w-8 h-8 flex items-center justify-center text-[var(--cn-text-secondary)] hover:text-[var(--cn-text-primary)] hover:bg-[var(--cn-surface-hover)] transition-colors cursor-pointer"
            >
              {isMaximized ? <IconCopy size={12} strokeWidth={2} /> : <IconSquare size={12} strokeWidth={2} />}
            </button>
            <button
              type="button"
              onClick={handleClose}
              title="Close window"
              aria-label="Close"
              className="w-9 h-8 flex items-center justify-center text-[var(--cn-text-secondary)] hover:text-white hover:bg-[#E81123] transition-colors cursor-pointer"
            >
              <IconX size={13} strokeWidth={2} />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
