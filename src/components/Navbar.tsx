import {
  BookOpen,
  CalendarClock,
  ClipboardCheck,
  FolderHeart,
  Layers,
  LayoutDashboard,
  Moon,
  Search,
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
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#2b381b] text-white shadow-md dark:bg-[#1f2913]">
        {/* Row 1: Brand + Author Badge + Theme Toggle */}
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex items-center justify-between gap-3 py-2.5">
            {/* Left: Official GDQPAN Logo + Brand Title */}
            <button
              type="button"
              onClick={() => onSelectTab('dashboard')}
              className="flex min-w-0 items-center gap-2.5 text-left focus:outline-none"
            >
              <img
                src="/logo-gdqpan.png"
                alt="Logo GDQPAN"
                className="h-10 w-auto shrink-0 object-contain drop-shadow-sm sm:h-11"
              />
              <div className="flex min-w-0 items-center gap-2">
                <span className="truncate text-base font-extrabold uppercase tracking-wide text-[#fefce8] sm:text-lg">
                  ÔN TẬP GDQPAN
                </span>
                <span className="hidden rounded-full border border-[#eab308]/40 bg-[#eab308]/15 px-2 py-0.5 text-[10px] font-bold tracking-wider text-[#fde047] xl:inline-flex">
                  {loadedCount}/{totalExpected}
                </span>
              </div>
            </button>

            {/* Right: Red Author Badge (sm+) + Mobile Search + Theme Toggle */}
            <div className="flex shrink-0 items-center gap-2">
              <a
                href="tel:0365750121"
                className="hidden items-center gap-1.5 rounded-lg bg-[#b91c1c] px-3.5 py-1.5 text-xs font-bold text-white shadow-sm ring-1 ring-white/10 transition hover:bg-red-800 sm:inline-flex md:text-sm"
                title="Liên hệ giảng viên: 0365750121"
              >
                <span className="text-sm leading-none text-[#facc15]" aria-hidden="true">
                  ★
                </span>
                <span>Phạm Anh Vĩnh - 0365750121 Đại học Sài Gòn</span>
              </a>

              <button
                type="button"
                onClick={() => onSelectTab('search')}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white/90 transition-colors hover:bg-white/20 hover:text-white lg:hidden"
                title="Tìm kiếm thông minh"
                aria-label="Tìm kiếm thông minh"
              >
                <Search className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onToggleTheme}
                className="flex h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/20"
                title={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
                aria-label="Chuyển đổi giao diện sáng/tối"
              >
                {isDark ? (
                  <>
                    <Sun className="h-4 w-4 text-[#facc15]" />
                    <span className="hidden sm:inline">Sáng</span>
                  </>
                ) : (
                  <>
                    <Moon className="h-4 w-4 text-[#fde047]" />
                    <span className="hidden sm:inline">Tối</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Mobile Author Badge Strip (< sm) */}
          <div className="pb-2 sm:hidden">
            <a
              href="tel:0365750121"
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#b91c1c] px-3 py-1.5 text-center text-[11px] font-bold text-white shadow-sm ring-1 ring-white/10 transition active:bg-red-800"
            >
              <span className="text-xs leading-none text-[#facc15]" aria-hidden="true">
                ★
              </span>
              <span className="truncate">Phạm Anh Vĩnh - 0365750121 · ĐH Sài Gòn</span>
            </a>
          </div>
        </div>

        {/* Row 2: Desktop Navigation Tabs */}
        <div className="hidden border-t border-white/10 lg:block">
          <nav
            className="mx-auto flex max-w-7xl items-center gap-1.5 px-4 py-2 sm:px-6"
            aria-label="Điều hướng chính"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm transition-colors ${
                    isActive
                      ? 'bg-[#eab308] font-bold text-[#1f2913] shadow-sm'
                      : 'font-semibold text-white/90 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#2b381b]/95 px-1 py-1.5 backdrop-blur-md dark:bg-[#1f2913]/95 lg:hidden"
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
                className={`flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[10px] transition-colors ${
                  isActive
                    ? 'bg-[#eab308] font-bold text-[#1f2913] shadow-sm'
                    : 'font-medium text-white/80 hover:bg-white/10 hover:text-white'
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
