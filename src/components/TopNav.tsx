import React from 'react';
import { version } from '../../package.json';

export type AppView = 'clock' | 'stages' | 'journal' | 'settings';

interface TopNavProps {
  activeView: AppView;
  onChangeView: (view: AppView) => void;
  onOpenBackup: () => void;
}

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: 'clock', label: 'Đồng hồ' },
  { id: 'stages', label: 'Giai đoạn' },
  { id: 'journal', label: 'Nhật ký' },
  { id: 'settings', label: 'Cài đặt' },
];

export const TopNav: React.FC<TopNavProps> = ({
  activeView,
  onChangeView,
  onOpenBackup,
}) => {
  return (
    <header className="relative z-20 border-b border-stone-200/80 bg-[#F7F6F2]/85 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3 sm:gap-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => onChangeView('clock')}
          className="inline-flex items-center gap-2 font-display text-base sm:text-lg font-medium tracking-tight text-zinc-900 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 rounded-md"
        >
          <img src={`${import.meta.env.BASE_URL}life-clock.svg`} alt="" width="32" height="32" className="shrink-0" />
          <span className="flex flex-col items-start leading-tight">
            <span>Đồng Hồ Cuộc Đời</span>
            <span className="font-sans text-[10px] font-medium tracking-normal text-zinc-500">v{version}</span>
          </span>
        </button>

        {/* Zone 2: 4 Clean Single-Line Text Navigation Links (Desktop) */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden md:flex items-center gap-7"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeView(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 rounded-sm ${
                  isActive
                    ? 'text-zinc-900'
                    : 'text-zinc-500 hover:text-zinc-900'
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute left-0 right-0 -bottom-[21px] h-[2px] transition-opacity duration-200 ${
                    isActive ? 'opacity-100' : 'opacity-0'
                  }`}
                  style={{ backgroundColor: 'var(--accent)' }}
                />
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenBackup}
            className="px-4 py-2 text-xs font-medium text-white bg-zinc-900 rounded-xl hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/30"
          >
            Sao lưu
          </button>
        </div>
      </div>

      {/* Mobile Clean Navigation Bar (non-sticky, single-line controls) */}
      <nav
        aria-label="Điều hướng di động"
        className="md:hidden border-t border-stone-200/70 px-4 py-2 flex items-center justify-around gap-2"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeView(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer rounded-lg ${
                isActive
                  ? 'text-zinc-900 bg-white border border-stone-200/90'
                  : 'text-zinc-500 hover:text-zinc-900'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
