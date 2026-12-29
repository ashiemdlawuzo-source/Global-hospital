import { Bot, Home, MessageCircle, Stethoscope, User, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MobileBottomNavProps {
  currentPage: string;
  unread: number;
  doctorAlerts: number;
  onNavigate: (page: string) => void;
}

interface TabItem {
  id: string;
  label: string;
  icon: LucideIcon;
  free?: boolean;
}

const tabs: TabItem[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'doctors', label: 'Doctors', icon: Stethoscope },
  { id: 'ai-doctor', label: 'AI Doctor', icon: Bot, free: true },
  { id: 'messages', label: 'Messages', icon: MessageCircle },
  { id: 'profile', label: 'Profile', icon: User },
];

export function MobileBottomNav({ currentPage, unread, doctorAlerts, onNavigate }: MobileBottomNavProps) {
  return (
    <nav
      aria-label="Main navigation"
      className="fixed inset-x-0 bottom-0 z-40 h-16 rounded-t-2xl border-t border-slate-200 bg-white shadow-[0_-4px_16px_rgba(15,23,42,0.08)] md:hidden"
    >
      <ul className="mx-auto grid h-full max-w-md grid-cols-5 items-center px-1">
        {tabs.map((tab) => {
          const active = currentPage === tab.id;
          const Icon = tab.icon;
          return (
            <li key={tab.id} className="flex justify-center">
              <button
                onClick={() => onNavigate(tab.id)}
                aria-current={active ? 'page' : undefined}
                className="flex flex-col items-center gap-0.5 rounded-lg px-1 py-1 text-[11px] transition-colors"
              >
                <span
                  className={cn(
                    'relative flex h-8 w-12 items-center justify-center rounded-full transition-colors duration-200',
                    active ? 'bg-sky-100 text-sky-600' : 'text-slate-500',
                  )}
                >
                  <Icon className="h-5 w-5" />
                  {tab.id === 'messages' && unread > 0 && (
                    <span className="absolute right-2 top-0 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white">
                      <span className="sr-only">{unread} unread</span>
                    </span>
                  )}
                  {tab.id === 'profile' && doctorAlerts > 0 && (
                    <span className="absolute -right-0.5 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[9px] font-bold text-white ring-2 ring-white">
                      {doctorAlerts}
                      <span className="sr-only">new booking updates</span>
                    </span>
                  )}
                  {tab.free && (
                    <span className="absolute -right-1 -top-1 rounded-full bg-emerald-500 px-1 text-[9px] font-bold uppercase leading-4 text-white ring-2 ring-white">
                      Free
                    </span>
                  )}
                </span>
                <span className={cn(active ? 'font-semibold text-sky-600' : 'font-medium text-slate-600')}>
                  {tab.label}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
