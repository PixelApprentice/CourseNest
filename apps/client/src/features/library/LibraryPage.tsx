import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useVaultCourses, getCourseProgressPercent, removeCourseFromVault, type CourseData } from '../../lib/courseStore';
import { CourseCard } from '../../components/CourseCard';
import { 
  IconSearch, 
  IconLayoutGrid, 
  IconList, 
  IconUpload, 
  IconAlertTriangle, 
  IconBook, 
  IconDeviceFloppy,
  IconSparkles,
  IconArchive
} from '@tabler/icons-react';

type FilterType = 'all' | 'in_progress' | 'completed';
type SortType = 'recent' | 'title' | 'duration' | 'progress';

export function LibraryPage() {
  const navigate = useNavigate();
  const { courses } = useVaultCourses();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const [activeSort, setActiveSort] = useState<SortType>('recent');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);

  // Confirmation modal state for removing downloads
  const [removingCourseId, setRemovingCourseId] = useState<string | null>(null);

  const handleConfirmRemove = async () => {
    if (removingCourseId) {
      await removeCourseFromVault(removingCourseId);
      setRemovingCourseId(null);
    }
  };

  const handleDropFiles = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFiles(false);
    if (!e.dataTransfer.files || e.dataTransfer.files.length === 0) return;
    const files = Array.from(e.dataTransfer.files);
    navigate('/import', { state: { droppedFiles: files } });
  };

  // Filter & Search Logic
  const filteredCourses = courses.filter((course: CourseData) => {
    const matchesSearch =
      course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      course.instructorName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      course.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      course.tags.some((t: string) => t.toLowerCase().includes(searchQuery.toLowerCase()));

    if (!matchesSearch) return false;

    const progress = getCourseProgressPercent(course);

    if (activeFilter === 'in_progress') {
      return progress > 0 && progress < 100;
    }
    if (activeFilter === 'completed') {
      return progress === 100;
    }
    return true;
  });

  // Sort Logic
  filteredCourses.sort((a: CourseData, b: CourseData) => {
    if (activeSort === 'title') {
      return a.title.localeCompare(b.title);
    }
    if (activeSort === 'duration') {
      return (b.estimatedDurationMinutes ?? 0) - (a.estimatedDurationMinutes ?? 0);
    }
    if (activeSort === 'progress') {
      return getCourseProgressPercent(b) - getCourseProgressPercent(a);
    }
    return new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime();
  });

  return (
    <div 
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingFiles(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) {
          setIsDraggingFiles(false);
        }
      }}
      onDrop={handleDropFiles}
      className="p-4 sm:p-6 md:p-10 max-w-6xl mx-auto space-y-6 sm:space-y-8 relative"
    >
      {/* Global Drag-and-Drop Overlay */}
      {isDraggingFiles && (
        <div className="fixed inset-0 z-50 bg-[var(--cn-surface)]/90 backdrop-blur-md border-4 border-dashed border-[var(--cn-primary)] flex flex-col items-center justify-center p-8 space-y-4 pointer-events-none">
          <div className="w-20 h-20 rounded-2xl bg-[var(--cn-primary-tint)] text-[var(--cn-primary)] flex items-center justify-center animate-pulse shadow-xl">
            <IconArchive size={40} />
          </div>
          <h2 className="text-2xl font-extrabold text-[var(--cn-text-primary)]">
            Drop Course Archive(s) or Folder Here
          </h2>
          <p className="text-sm font-mono text-[var(--cn-text-muted)]">
            Files will be transferred directly to the offline importer.
          </p>
        </div>
      )}

      {/* Header & Main Action */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-[var(--cn-primary)] font-semibold mb-1">
            <IconDeviceFloppy size={14} />
            <span>LOCAL REPOSITORY</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-[var(--cn-text-primary)]">
            My Courses
          </h1>
          <p className="text-xs md:text-sm text-[var(--cn-text-secondary)] mt-1">
            Access all your offline courses, videos, and study materials.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start md:self-auto flex-wrap">
          <Link
            to="/import"
            className="cn-btn cn-btn-md cn-btn-primary"
          >
            <IconUpload size={15} />
            <span>Import Materials</span>
          </Link>

          <Link
            to="/studio"
            className="cn-btn cn-btn-md cn-btn-secondary"
            title="Create a custom course manually"
          >
            <IconSparkles size={14} />
            <span>Create Manually</span>
          </Link>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="bg-[var(--cn-surface)] p-4 rounded-xl border border-[var(--cn-border)] flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* Search Input */}
        <div className="relative flex-1">
          <IconSearch size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--cn-text-muted)]" />
          <input
            id="library-search-input"
            type="text"
            placeholder="Search by title, subject, or instructor..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-lg border border-[var(--cn-border)] bg-[var(--cn-bg)] text-xs text-[var(--cn-text-primary)] placeholder-[var(--cn-text-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--cn-primary)] transition-[border-color,box-shadow] duration-150 ease-out font-mono"
          />
        </div>

        {/* Filter Chips & View Mode */}
        <div className="flex items-center gap-3 shrink-0 flex-wrap">
          <div className="flex items-center bg-[var(--cn-bg)] p-1 rounded-lg border border-[var(--cn-border)] text-xs font-mono">
            {(['all', 'in_progress', 'completed'] as const).map((filterKey) => (
              <button
                key={filterKey}
                onClick={() => setActiveFilter(filterKey)}
                className={`px-3 py-1 rounded-md font-medium capitalize transition-[background-color,color,box-shadow,transform] duration-150 ease-out active:scale-95 ${
                  activeFilter === filterKey
                    ? 'bg-[var(--cn-surface)] text-[var(--cn-primary)] shadow-xs font-semibold'
                    : 'text-[var(--cn-text-secondary)] hover:text-[var(--cn-text-primary)]'
                }`}
              >
                {filterKey.replace('_', ' ')}
              </button>
            ))}
          </div>

          {/* Sort Dropdown */}
          <select
            value={activeSort}
            onChange={(e) => setActiveSort(e.target.value as SortType)}
            className="px-3 py-1.5 rounded-lg border border-[var(--cn-border)] bg-[var(--cn-surface)] text-xs text-[var(--cn-text-secondary)] font-mono focus:outline-none focus:ring-1 focus:ring-[var(--cn-primary)]"
          >
            <option value="recent">Recently Added</option>
            <option value="progress">Highest Progress</option>
            <option value="title">Title (A-Z)</option>
            <option value="duration">Longest Duration</option>
          </select>

          {/* View Mode Toggle */}
          <div className="flex items-center border border-[var(--cn-border)] rounded-lg overflow-hidden bg-[var(--cn-bg)]">
            <button
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`p-2 transition-[background-color,color,transform] duration-150 ease-out active:scale-90 ${
                viewMode === 'grid'
                  ? 'bg-[var(--cn-primary-tint)] text-[var(--cn-primary)]'
                  : 'text-[var(--cn-text-muted)] hover:bg-[var(--cn-surface)]'
              }`}
            >
              <IconLayoutGrid size={15} />
            </button>
            <button
              onClick={() => setViewMode('list')}
              aria-label="List view"
              className={`p-2 transition-[background-color,color,transform] duration-150 ease-out active:scale-90 ${
                viewMode === 'list'
                  ? 'bg-[var(--cn-primary-tint)] text-[var(--cn-primary)]'
                  : 'text-[var(--cn-text-muted)] hover:bg-[var(--cn-surface)]'
              }`}
            >
              <IconList size={15} />
            </button>
          </div>
        </div>
      </div>

      {/* Courses List / Grid */}
      {filteredCourses.length === 0 ? (
        <div className="border border-dashed border-[var(--cn-border)] rounded-2xl p-12 text-center bg-[var(--cn-surface)] space-y-4">
          <IconBook size={40} className="mx-auto text-[var(--cn-text-muted)]" />
          <div className="space-y-1">
            <h2 className="font-bold text-base text-[var(--cn-text-primary)]">
              {searchQuery ? 'No matching courses found' : 'You have no courses yet'}
            </h2>
            <p className="text-xs text-[var(--cn-text-muted)] max-w-md mx-auto">
              {searchQuery
                ? `No courses matching "${searchQuery}". Try adjusting your keywords or clearing the filter.`
                : 'Add course folders, PDFs, or ZIP archives to study completely offline.'}
            </p>
          </div>
          {searchQuery ? (
            <button
              onClick={() => {
                setSearchQuery('');
                setActiveFilter('all');
              }}
              className="px-4 py-2 rounded-lg border border-[var(--cn-border)] text-xs font-mono font-medium text-[var(--cn-text-secondary)] hover:bg-[var(--cn-surface-subtle)]"
            >
              Reset Search & Filters
            </button>
          ) : (
            <Link
              to="/import"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--cn-primary)] text-[var(--cn-primary-text)] text-xs font-semibold hover:bg-[var(--cn-primary-hover)] transition-[background-color,transform] duration-150 ease-out active:scale-95 shadow-sm"
            >
              <IconUpload size={14} />
              <span>Add Course Materials</span>
            </Link>
          )}
        </div>
      ) : (
        <div
          className={
            viewMode === 'grid'
              ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
              : 'flex flex-col gap-4'
          }
        >
          {filteredCourses.map((course: CourseData) => {
            const progress = getCourseProgressPercent(course);
            const totalLessons = course.sections.reduce((acc: number, s) => acc + s.lessons.length, 0);

            return (
              <CourseCard
                key={course.id}
                course={course}
                viewMode={viewMode}
                progressPercent={progress}
                totalSections={course.sections.length}
                totalLessons={totalLessons}
                lastLessonId={course.sections[0]?.lessons[0]?.id}
                onRemoveDownload={(id) => setRemovingCourseId(id)}
              />
            );
          })}
        </div>
      )}

      {/* Confirmation Dialog: Delete / Remove Course from Vault */}
      {removingCourseId && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-[var(--cn-surface)] border border-[var(--cn-border)] rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150 ease-out">
            <div className="flex items-center gap-3 text-[var(--cn-warning)]">
              <div className="w-10 h-10 rounded-full bg-[var(--cn-warning-tint)] flex items-center justify-center shrink-0">
                <IconAlertTriangle size={20} />
              </div>
              <h2 className="font-bold text-base text-[var(--cn-text-primary)]">
                Remove Course from Library?
              </h2>
            </div>

            <p className="text-xs text-[var(--cn-text-secondary)] leading-relaxed">
              This will remove this course and its media files from your local offline storage.
            </p>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--cn-border)]">
              <button
                onClick={() => setRemovingCourseId(null)}
                className="px-4 py-2 rounded-lg border border-[var(--cn-border)] text-xs font-medium text-[var(--cn-text-secondary)] hover:bg-[var(--cn-surface-subtle)]"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmRemove}
                className="px-4 py-2 rounded-lg bg-[var(--cn-danger)] text-white text-xs font-semibold hover:bg-[var(--cn-danger)]/90"
              >
                Confirm Removal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
