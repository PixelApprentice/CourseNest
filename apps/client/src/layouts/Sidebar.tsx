import { NavLink } from 'react-router-dom';
import {
  IconLayoutDashboard,
  IconBooks,
  IconUpload,
  IconSettings,
  IconSparkles,
  IconChevronLeft,
  IconChevronRight,
  IconX,
} from '@tabler/icons-react';
import { BrandLogo } from '../components/BrandLogo';
import { ThemeBackdropPattern } from '../components/ThemeBackdropPattern';
import { useVaultCourses } from '../lib/courseStore';

interface SidebarProps {
  isCollapsed?: boolean;
  isMobileDrawer?: boolean;
  onToggleCollapse?: () => void;
  className?: string;
}

export function Sidebar({
  isCollapsed = false,
  isMobileDrawer = false,
  onToggleCollapse,
  className = '',
}: SidebarProps) {
  const { courses } = useVaultCourses();

  const navItems = [
    { to: '/', icon: IconLayoutDashboard, label: 'Overview' },
    { to: '/library', icon: IconBooks, label: 'My Courses' },
    { to: '/import', icon: IconUpload, label: 'Import Materials' },
    { to: '/studio', icon: IconSparkles, label: 'Course Studio' },
    { to: '/settings', icon: IconSettings, label: 'Settings' },
  ];

  return (
    <aside
      className={`flex flex-col h-full bg-[var(--cn-surface)] select-none transition-[width] duration-200 ease-out overflow-hidden relative ${className}`}
      aria-label="Main Navigation"
    >
      {/* Theme Backdrop Pattern Overlay on Sidebar Surface */}
      <ThemeBackdropPattern
        className="absolute inset-0 pointer-events-none z-0 overflow-hidden select-none"
        opacityClassName="opacity-[0.05]"
        idPrefix="sidebar"
      />

      <div className="relative z-10 flex flex-col h-full min-h-0">
        {/* Top Row: Mobile drawer keeps BrandLogo + Close; desktop avoids duplicating TitleBar logo */}
        {isMobileDrawer ? (
          <div className="h-12 shrink-0 border-b border-[var(--cn-border)] flex items-center justify-between px-4">
            <BrandLogo size="sm" showBadge={false} showText />
            {onToggleCollapse && (
              <button
                type="button"
                onClick={onToggleCollapse}
                title="Close navigation menu"
                aria-label="Close navigation menu"
                className="w-8 h-8 flex items-center justify-center rounded-lg text-[var(--cn-text-secondary)] hover:text-[var(--cn-text-primary)] hover:bg-[var(--cn-surface-hover)] transition-colors cursor-pointer"
              >
                <IconX size={18} />
              </button>
            )}
          </div>
        ) : (
          <div
            className={`h-10 shrink-0 border-b border-[var(--cn-border)]/70 flex items-center transition-all ${
              isCollapsed ? 'px-2 justify-center' : 'px-4 justify-between'
            }`}
          >
            {!isCollapsed && (
              <span className="text-[11px] font-semibold tracking-wider uppercase text-[var(--cn-text-muted)] font-mono">
                Workspace
              </span>
            )}
            {onToggleCollapse && (
              <button
                type="button"
                onClick={onToggleCollapse}
                title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar to icon rail'}
                aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar to icon rail'}
                className="w-7 h-7 flex items-center justify-center rounded-md text-[var(--cn-text-secondary)] hover:text-[var(--cn-text-primary)] hover:bg-[var(--cn-surface-hover)] transition-colors cursor-pointer"
              >
                {isCollapsed ? <IconChevronRight size={16} /> : <IconChevronLeft size={16} />}
              </button>
            )}
          </div>
        )}

        {/* Primary Navigation */}
        <nav className={`flex-1 space-y-1 overflow-y-auto ${isCollapsed ? 'px-1.5 py-3' : 'px-3 py-3'}`}>
          {isMobileDrawer && (
            <div className="px-3 pb-1.5 text-[11px] font-semibold tracking-wider uppercase text-[var(--cn-text-muted)] font-mono">
              Workspace
            </div>
          )}

          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              title={isCollapsed ? label : undefined}
              className={({ isActive }) =>
                `group relative flex items-center rounded-xl text-[13px] font-medium transition-[background-color,color,box-shadow,transform] duration-150 ease-out active:scale-[0.98] ${
                  isCollapsed ? 'justify-center p-2.5 my-1' : 'gap-3 px-3.5 py-2.5'
                } ${
                  isActive
                    ? 'bg-[var(--cn-primary-tint)] text-[var(--cn-primary)] font-semibold shadow-xs'
                    : 'text-[var(--cn-text-secondary)] hover:bg-[var(--cn-surface-subtle)] hover:text-[var(--cn-text-primary)]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[var(--cn-primary)]" />
                  )}
                  <Icon
                    size={18}
                    className={
                      isActive
                        ? 'text-[var(--cn-primary)] shrink-0'
                        : 'text-[var(--cn-text-muted)] group-hover:text-[var(--cn-text-primary)] transition-colors shrink-0'
                    }
                  />
                  {!isCollapsed && (
                    <>
                      <span className="flex-1 truncate">{label}</span>
                      {to === '/library' && courses.length > 0 && (
                        <span className="px-1.5 py-0.5 rounded text-[11px] font-mono font-medium bg-[var(--cn-surface-subtle)] text-[var(--cn-text-secondary)] border border-[var(--cn-border)]">
                          {courses.length}
                        </span>
                      )}
                    </>
                  )}
                  {isCollapsed && to === '/library' && courses.length > 0 && (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[var(--cn-primary)]" />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>
    </aside>
  );
}
