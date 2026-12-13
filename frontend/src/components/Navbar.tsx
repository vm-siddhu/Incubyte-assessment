import { CalendarDays, LogOut, ShieldCheck, Ticket } from 'lucide-react';
import { User } from '../types/api';

export type ActiveTab = 'events' | 'bookings' | 'admin';

interface NavbarProps {
  user: User;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onLogout: () => void;
}

export function Navbar({ user, activeTab, onSelectTab, onLogout }: NavbarProps) {
  const tabClass = (tab: ActiveTab) =>
    `flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-all ${
      activeTab === tab
        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25'
        : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 shadow-lg shadow-indigo-500/20">
            <Ticket className="h-5 w-5 text-white" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-white">StagePass</span>
            <p className="text-xs text-slate-400">Live Events &amp; Ticketing</p>
          </div>
        </div>

        <nav className="flex items-center gap-1.5" aria-label="Primary Navigation">
          <button type="button" className={tabClass('events')} onClick={() => onSelectTab('events')}>
            <CalendarDays className="h-4 w-4" />
            Upcoming Events
          </button>

          <button
            type="button"
            className={tabClass('bookings')}
            onClick={() => onSelectTab('bookings')}
          >
            <Ticket className="h-4 w-4" />
            My Bookings
          </button>

          {user.role === 'ADMIN' && (
            <button
              type="button"
              className={tabClass('admin')}
              onClick={() => onSelectTab('admin')}
            >
              <ShieldCheck className="h-4 w-4" />
              Admin Console
            </button>
          )}
        </nav>

        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <div className="text-sm font-medium text-white">{user.name}</div>
            <div className="flex items-center justify-end gap-1.5 text-xs text-slate-400">
              <span>{user.email}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                  user.role === 'ADMIN'
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    : 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                }`}
              >
                {user.role}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:bg-slate-800 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>
    </header>
  );
}
