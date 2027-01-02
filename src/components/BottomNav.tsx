import { CalendarDays, Church, Home } from 'lucide-react';
import type { RouteKey } from '../types';

interface BottomNavProps {
  activeRoute: RouteKey;
  onNavigate: (route: RouteKey) => void;
}

const TABS: {
  key: Exclude<RouteKey, 'administrador'>;
  label: string;
  Icon: typeof Home;
}[] = [
  { key: 'inicio', label: 'Inicio', Icon: Home },
  { key: 'cultos', label: 'Cultos', Icon: Church },
  { key: 'eventos', label: 'Eventos', Icon: CalendarDays },
];

export function BottomNav({ activeRoute, onNavigate }: BottomNavProps) {
  if (activeRoute === 'administrador') return null;

  return (
    <nav
      aria-label="Navegación inferior"
      className="fixed right-0 bottom-3 left-0 z-30 mx-auto w-full max-w-md px-4 md:hidden"
    >
      <ul className="glass-island grid grid-cols-3 gap-1 rounded-full p-1.5">
        {TABS.map(({ key, label, Icon }) => {
          const active = activeRoute === key;
          return (
            <li key={key}>
              <a
                href={`#${key}`}
                aria-current={active ? 'page' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(key);
                }}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-full px-2 py-1.5 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#3B82F6] ${
                  active
                    ? 'bg-white/[0.14] text-[#F2F4FF] ring-1 ring-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]'
                    : 'text-[#B8BCE0] hover:bg-white/[0.06] hover:text-[#F2F4FF]'
                }`}
              >
                <Icon
                  className="h-5 w-5"
                  strokeWidth={active ? 2.4 : 1.9}
                  aria-hidden="true"
                />
                <span className="text-[11px] font-semibold leading-tight whitespace-nowrap shrink-0">
                  {label}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
