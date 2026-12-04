import {
  BookOpen,
  CalendarClock,
  ClipboardCheck,
  FolderHeart,
  Layers,
  LayoutDashboard,
  Moon,
  Search,
  Shield,
  Sun,
} from 'lucide-react';
import type { AppTab } from '../types/quiz';

interface NavbarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  loadedCount: number;
  totalExpected: number;
}

const NAV_ITEMS: { id: AppTab; label: string; shortLabel: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Tổng quan', shortLabel: 'Tổng quan', icon: LayoutDashboard },
  { id: 'practice', label: 'Ôn chuyên đề', shortLabel: 'Ôn tập', icon: BookOpen },
  { id: 'memory', label: 'Số liệu & Mốc', shortLabel: 'Số liệu', icon: CalendarClock },
  { id: 'flashcard', label: 'Flashcard', shortLabel: 'Thẻ nhớ', icon: Layers },
  { id: 'exam', label: 'Thi thử', shortLabel: 'Thi thử', icon: ClipboardCheck },
  { id: 'search', label: 'Tìm kiếm', shortLabel: 'Tìm kiếm', icon: Search },
  { id: 'notebook', label: 'Sổ tay', shortLabel: 'Sổ tay', icon: FolderHeart },
];

export function Navbar({
  activeTab,
  onSelectTab,
  isDark,
  onToggleTheme,
  loadedCount,
  totalExpected,
}: NavbarProps) {
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-army-200/70 bg-white/90 backdrop-blur-md dark:border-army-800/80 dark:bg-army-950/90">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          {/* Brand */}
          <button
            type="button"
            onClick={() => onSelectTab('dashboard')}
            className="flex items-center gap-2.5 text-left focus:outline-none"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-army-600 text-brass-400 shadow-sm ring-1 ring-brass-500/40">
              <Shield className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-extrabold tracking-tight text-army-700 dark:text-army-100 sm:text-base">
                  GDQPAN V5
                </span>
                <span className="hidden rounded-full bg-brass-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brass-800 dark:bg-brass-900/40 dark:text-brass-300 sm:inline-block">
                  {loadedCount}/{totalExpected}
                </span>
              </div>
              <p className="hidden text-[11px] text-slate-500 dark:text-slate-400 md:block">
                Ngân hàng 1.328 câu hỏi · 4 Phần · 24 Chuyên đề
              </p>
            </div>
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Điều hướng chính">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-army-600 text-white shadow-sm dark:bg-army-500'
                      : 'text-slate-600 hover:bg-army-50 hover:text-army-700 dark:text-slate-300 dark:hover:bg-army-900/70 dark:hover:text-army-100'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onSelectTab('search')}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:border-army-300 hover:bg-army-50 hover:text-army-700 dark:border-army-800 dark:text-slate-300 dark:hover:bg-army-900 lg:hidden"
              title="Tìm kiếm thông minh"
              aria-label="Tìm kiếm thông minh"
            >
              <Search className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              className="flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-army-300 hover:bg-army-50 hover:text-army-700 dark:border-army-800 dark:bg-army-900/60 dark:text-slate-200 dark:hover:bg-army-800"
              title={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
              aria-label="Chuyển đổi giao diện sáng/tối"
            >
              {isDark ? (
                <>
                  <Sun className="h-4 w-4 text-brass-400" />
                  <span className="hidden sm:inline">Sáng</span>
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4 text-army-600" />
                  <span className="hidden sm:inline">Tối</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-1 py-1.5 backdrop-blur-md dark:border-army-800 dark:bg-army-950/95 lg:hidden"
        aria-label="Điều hướng di động"
      >
        <div className="mx-auto grid max-w-lg grid-cols-7 gap-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[10px] font-medium transition-colors ${
                  isActive
                    ? 'bg-army-50 text-army-700 dark:bg-army-800/80 dark:text-brass-300'
                    : 'text-slate-500 hover:text-army-600 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="truncate">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
