import {
  AlertTriangle,
  Building2,
  HeartHandshake,
  Map,
  ShieldCheck,
} from 'lucide-react';
import type { AppView } from '../types/emergency';

interface MobileNavProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
}

const ITEMS: Array<{ id: AppView; label: string; icon: typeof Map }> = [
  { id: 'map', label: 'Map', icon: Map },
  { id: 'shelters', label: 'Shelters', icon: Building2 },
  { id: 'incidents', label: 'Hazards', icon: AlertTriangle },
  { id: 'aid', label: 'Aid', icon: HeartHandshake },
  { id: 'safety', label: 'Safety', icon: ShieldCheck },
];

export function MobileNav({ activeView, onSelectView }: MobileNavProps) {
  return (
    <nav
      aria-label="Mobile quick navigation"
      className="fixed bottom-0 inset-x-0 z-30 flex h-14 items-center justify-around border-t border-[#E2E8F0] bg-white/95 backdrop-blur-sm lg:hidden no-print"
    >
      {ITEMS.map((item) => {
        const Icon = item.icon;
        const active = activeView === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectView(item.id)}
            className={`flex h-full flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              active ? 'text-[#D9531E]' : 'text-[#64748B] hover:text-[#0F172A]'
            }`}
          >
            <Icon className="h-4 w-4" strokeWidth={active ? 2.2 : 1.8} />
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
