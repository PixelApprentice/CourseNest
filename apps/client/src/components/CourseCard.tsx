import { Link } from 'react-router-dom';
import type { CourseData } from '../lib/courseStore';
import { 
  IconCircleCheck, 
  IconClock, 
  IconPlayerPlay, 
  IconStack2, 
  IconTrash,
  IconFileText,
  IconDeviceFloppy,
  IconAlertTriangle
} from '@tabler/icons-react';

interface CourseCardProps {
  course: CourseData;
  progressPercent?: number;
  lastLessonId?: string;
  totalLessons?: number;
  totalSections?: number;
  onRemoveDownload?: (courseId: string) => void;
  viewMode?: 'grid' | 'list';
}

export function CourseCard({
  course,
  progressPercent = 0,
  lastLessonId,
  totalLessons = 4,
  totalSections = 2,
  onRemoveDownload,
  viewMode = 'grid',
}: CourseCardProps) {
  const durationHours = course.estimatedDurationMinutes 
    ? `${(course.estimatedDurationMinutes / 60).toFixed(1)}h` 
    : null;

  const codeMatch = course.id ? course.id.match(/([a-zA-Z]+)(\d+)/) : null;
  const courseCode = (codeMatch && codeMatch[1] && codeMatch[2])
    ? `${codeMatch[1].toUpperCase()}-${codeMatch[2]}`
    : 'COURSE';

  return (
    <div
      className={`course-card group relative rounded-xl border border-[var(--cn-border)] bg-[var(--cn-surface)] hover:border-[var(--cn-border-highlight)] transition-[border-color,box-shadow,transform] duration-150 ease-out hover:-translate-y-0.5 overflow-hidden flex ${
        viewMode === 'list' ? 'flex-col sm:flex-row sm:items-center p-4 sm:p-5 gap-4 sm:gap-6' : 'flex-col'
      }`}
    >
      {/* Header / Preview Area */}
      <div
        className={`${
          viewMode === 'list'
            ? 'w-full sm:w-52 h-44 sm:h-36 rounded-lg shrink-0'
            : 'w-full h-36'
        } relative overflow-hidden bg-[var(--cn-surface-subtle)] border-b border-[var(--cn-border)] flex flex-col justify-between p-4`}
      >
        {course.thumbnailUrl && (
          <img
            src={course.thumbnailUrl}
            alt={course.title}
            className="absolute inset-0 w-full h-full object-cover z-0"
          />
        )}
        {course.thumbnailUrl && (
          <div className="absolute inset-0 bg-black/45 z-[1] backdrop-blur-[0.5px]" />
        )}
        <div 
          className="absolute inset-0 opacity-15 pointer-events-none z-[2]"
          style={{
            backgroundImage: `radial-gradient(var(--cn-border) 1px, transparent 1px)`,
            backgroundSize: '16px 16px',
          }}
        />

        {/* Top Badges */}
        <div className="relative z-10 flex items-center justify-between">
          <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-[var(--cn-surface)] border border-[var(--cn-border)] text-[var(--cn-primary)] shadow-xs">
            {courseCode}
          </span>

          {course.storageTier === 'external' ? (
            !course.storageStatus || course.storageStatus === 'Checking' ? (
              <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-medium bg-[var(--cn-surface)] border border-[var(--cn-border)] text-[var(--cn-text-secondary)] shadow-xs animate-pulse">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--cn-text-muted)]" />
                <span>CHECKING STORAGE...</span>
              </div>
            ) : course.isExternalMissing ? (
              <div className="flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-[var(--cn-warning-tint)] border border-[var(--cn-warning)]/40 text-[var(--cn-warning)] shadow-xs animate-pulse">
                <IconAlertTriangle size={11} className="text-[var(--cn-warning)]" />
                <span>
                  {course.storageStatus === 'Drive disconnected'
                    ? 'DRIVE DISCONNECTED'
                    : course.storageStatus === 'Folder missing'
                    ? 'FOLDER MISSING'
                    : course.storageStatus === 'Permission denied'
                    ? 'PERMISSION DENIED'
                    : course.storageStatus === 'Read timeout'
                    ? 'READ TIMEOUT'
                    : 'HDD OFFLINE'}
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-[var(--cn-primary-tint)] border border-[var(--cn-primary)]/40 text-[var(--cn-primary)] shadow-xs">
                <IconDeviceFloppy size={11} className="text-[var(--cn-primary)]" />
                <span>REMOVABLE HDD • AVAILABLE</span>
              </div>
            )
          ) : (
            <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-medium bg-[var(--cn-surface)] border border-[var(--cn-border)] text-[var(--cn-success)] shadow-xs">
              <IconCircleCheck size={12} className="text-[var(--cn-success)]" />
              <span>OFFLINE VAULT</span>
            </div>
          )}
        </div>

        {/* Course Info Preview */}
        <div className="relative z-10 flex items-end justify-between gap-2">
          <div className={`min-w-0 ${course.thumbnailUrl ? 'px-2 py-1 rounded-md bg-black/60 backdrop-blur-xs text-white' : ''}`}>
            <span className={`text-[11px] uppercase tracking-wider font-semibold font-mono block truncate ${course.thumbnailUrl ? 'text-white/80' : 'text-[var(--cn-text-muted)]'}`}>
              {course.subject || 'Course'}
            </span>
            <p className={`text-xs font-medium truncate ${course.thumbnailUrl ? 'text-white' : 'text-[var(--cn-text-secondary)]'}`}>
              {course.instructorName}
            </p>
          </div>

          <div className={`text-[11px] font-mono flex items-center gap-1 shrink-0 ${course.thumbnailUrl ? 'px-2 py-0.5 rounded-md bg-black/60 text-white' : 'text-[var(--cn-text-muted)]'}`}>
            <IconClock size={12} />
            <span>
              {course.estimatedDurationMinutes 
                ? `${Math.round(course.estimatedDurationMinutes / 60)}h ${course.estimatedDurationMinutes % 60 ? `${course.estimatedDurationMinutes % 60}m` : ''}`.trim()
                : `${course.sections?.reduce((a, s) => a + (s.lessons?.length || 0), 0) || 0} lessons`}
            </span>
          </div>
        </div>
      </div>

      {/* Course Info & Progress */}
      <div className="p-4 sm:p-5 flex-1 min-w-0 flex flex-col justify-between space-y-4">
        <div>
          <h3 className="font-sans font-bold text-base text-[var(--cn-text-primary)] group-hover:text-[var(--cn-primary)] transition-colors line-clamp-1 mb-1.5">
            {course.title}
          </h3>

          <p className="text-xs text-[var(--cn-text-secondary)] line-clamp-2 leading-relaxed">
            {course.description}
          </p>

          {course.isExternalMissing && (
            <div className="mt-2.5 p-2 rounded-lg bg-[var(--cn-warning-tint)] border border-[var(--cn-warning)]/30 text-[11px] font-mono text-[var(--cn-warning)] flex items-center gap-1.5">
              <IconAlertTriangle size={13} className="shrink-0" />
              <span className="truncate">
                {course.storageStatus === 'Drive disconnected'
                  ? `Drive disconnected (${course.externalMountPath || 'External USB'}). Reconnect drive to resume videos.`
                  : course.storageStatus === 'Folder missing'
                  ? `Course folder missing or renamed at: ${course.externalCourseDir || course.externalMountPath}.`
                  : course.storageStatus === 'Permission denied'
                  ? `Permission denied reading folder (${course.externalCourseDir}).`
                  : course.storageStatus === 'Read timeout'
                  ? `Disk read timed out on: ${course.externalMountPath || 'external drive'}.`
                  : `Storage offline (${course.externalMountPath || 'Removable disk'}). Reconnect to play videos. Notes are safe.`}
              </span>
            </div>
          )}
        </div>

        {/* Curriculum Metadata */}
        <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-[11px] font-mono text-[var(--cn-text-muted)] pt-1 border-t border-[var(--cn-border)]/60">
          <span className="flex items-center gap-1.5">
            <IconStack2 size={13} className="text-[var(--cn-primary)]" />
            {totalSections} Chapters
          </span>
          <span className="flex items-center gap-1.5">
            <IconFileText size={13} className="text-[var(--cn-primary)]" />
            {totalLessons} Lessons
          </span>
          {durationHours && (
            <span className="flex items-center gap-1.5">
              <IconClock size={13} className="text-[var(--cn-primary)]" />
              {durationHours}
            </span>
          )}
        </div>

        {/* Learning Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-[11px] font-mono">
            <span className="text-[var(--cn-text-muted)]">Progress</span>
            <span className="font-semibold text-[var(--cn-text-primary)]">{progressPercent}%</span>
          </div>
          <div className="h-1.5 w-full bg-[var(--cn-surface-subtle)] rounded-full overflow-hidden border border-[var(--cn-border)]">
            <div
              className="h-full bg-[var(--cn-primary)] rounded-full transition-[width] duration-300 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Action Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--cn-border)]/60">
          <Link
            to={lastLessonId ? `/course/${course.id}/lesson/${lastLessonId}` : `/course/${course.id}`}
            className="cn-btn cn-btn-sm cn-btn-primary"
          >
            <IconPlayerPlay size={13} />
            <span>{progressPercent > 0 ? 'Resume' : 'Start'}</span>
          </Link>

          <div className="flex items-center gap-1.5">
            <Link
              to={`/course/${course.id}`}
              className="cn-btn cn-btn-sm cn-btn-secondary"
            >
              Overview
            </Link>

            {onRemoveDownload && (
              <button
                onClick={() => onRemoveDownload(course.id)}
                title="Remove course from library"
                aria-label="Remove course from library"
                className="cn-btn cn-btn-sm cn-btn-danger !px-2"
              >
                <IconTrash size={14} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
