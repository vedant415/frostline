import { Menu, Plus, UserCheck } from 'lucide-react';
import type { AppView } from '../types/emergency';

interface HeaderProps {
  activeView: AppView;
  onOpenMobileMenu: () => void;
  onOpenReportModal: () => void;
  onOpenCheckInModal: () => void;
}

const VIEW_TITLES: Record<AppView, string> = {
  map: 'Dispatch Map',
  shelters: 'Warming Centers',
  incidents: 'Hazard Reports',
  aid: 'Neighbor Aid',
  safety: 'Safety Hub',
};

export function Header({
  activeView,
  onOpenMobileMenu,
  onOpenReportModal,
  onOpenCheckInModal,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-20 flex h-14 sm:h-16 items-center justify-between gap-4 border-b border-[#E2E8F0] bg-white px-4 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden flex h-10 w-10 items-center justify-center rounded-md border border-[#E2E8F0] text-[#0F172A] hover:bg-[#F1F5F9] shrink-0"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="hidden sm:inline text-[#64748B] whitespace-nowrap shrink-0">
            Northridge Emergency Grid
          </span>
          <span className="hidden sm:inline text-[#CBD5E1]" aria-hidden="true">
            /
          </span>
          <span className="font-semibold text-[#0F172A] truncate">
            {VIEW_TITLES[activeView]}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onOpenCheckInModal}
          className="inline-flex h-10 items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-3.5 text-sm font-medium text-[#0F172A] hover:bg-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <UserCheck className="h-4 w-4 text-[#15803D]" strokeWidth={2} />
          <span className="hidden sm:inline">I Am Safe</span>
          <span className="sm:hidden">Safe</span>
        </button>

        <button
          type="button"
          onClick={onOpenReportModal}
          className="inline-flex h-10 items-center gap-1.5 rounded-md bg-[#D9531E] px-4 text-sm font-semibold text-white hover:bg-[#BF4616] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" strokeWidth={2.2} />
          Report Hazard
        </button>
      </div>
    </header>
  );
}
