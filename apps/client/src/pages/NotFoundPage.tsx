import { Link } from 'react-router-dom';
import { IconHome, IconBooks, IconSettings, IconCompass } from '@tabler/icons-react';

export function NotFoundPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-5rem)] px-6 py-12 text-center">
      <div className="max-w-md w-full rounded-2xl border border-[var(--cn-border)] bg-[var(--cn-surface)] p-8 shadow-sm space-y-5">
        <div className="w-12 h-12 rounded-xl bg-[var(--cn-primary-tint)] text-[var(--cn-primary)] flex items-center justify-center mx-auto">
          <IconCompass size={24} />
        </div>

        <div className="space-y-2">
          <p className="text-5xl font-bold text-[var(--cn-text-muted)] font-mono tracking-tight">404</p>
          <h1 className="text-xl font-bold text-[var(--cn-text-primary)]">Page not found</h1>
          <p className="text-xs text-[var(--cn-text-secondary)] leading-relaxed">
            This route does not match a course or workspace view in your local vault.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <Link to="/" className="cn-btn cn-btn-md cn-btn-primary cn-btn-tactile px-4">
            <IconHome size={15} />
            <span>Overview</span>
          </Link>
          <Link to="/library" className="cn-btn cn-btn-md cn-btn-secondary px-4">
            <IconBooks size={15} />
            <span>My Courses</span>
          </Link>
          <Link to="/settings" className="cn-btn cn-btn-md cn-btn-secondary px-4">
            <IconSettings size={15} />
            <span>Settings</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
