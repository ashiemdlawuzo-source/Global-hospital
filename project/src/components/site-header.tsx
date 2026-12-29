import { useState } from 'react';
import { Bot, HeartPulse, Menu, MessageCircle, ShoppingCart, Stethoscope } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useCart } from '@/lib/use-cart';
import { useActorId } from '@/lib/actor';
import { useInbox } from '@/lib/use-inbox';
import { useDoctorDashboardBadge } from '@/lib/use-doctor-dashboard-badge';
import { navigateToPage } from '@/lib/navigate';
import { MobileBottomNav } from '@/components/mobile-bottom-nav';
import { MobileMenuDrawer } from '@/components/mobile-menu-drawer';

interface SiteHeaderProps {
  currentPage: string;
  onNavigate: (page: string) => void;
}

const navItems = [
  { id: 'home', label: 'Home' },
  { id: 'products', label: 'Products' },
  { id: 'doctors', label: 'Doctors' },
  { id: 'countries', label: 'Countries' },
];

const navLinkClass = (active: boolean) =>
  cn(
    'whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors',
    active ? 'bg-sky-50 text-sky-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
  );

export function SiteHeader({ currentPage, onNavigate }: SiteHeaderProps) {
  const { itemCount, openCart } = useCart();
  const actorId = useActorId();
  const { totalUnread } = useInbox(actorId);
  const { count: doctorAlerts } = useDoctorDashboardBadge(actorId);
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6 lg:px-8">
          <button
            onClick={() => onNavigate('home')}
            className="flex min-w-0 flex-shrink items-center gap-2 transition-opacity hover:opacity-80"
          >
            <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-sky-600 text-white">
              <HeartPulse className="h-5 w-5" />
            </div>
            <span className="hidden text-base font-bold text-slate-900 sm:inline sm:text-lg">Global Hospital</span>
            <span className="hidden text-lg font-bold text-sky-600 sm:inline">Pi</span>
          </button>

          <nav className="flex flex-shrink-0 items-center gap-1 md:hidden">
            <button
              onClick={() => onNavigate('home')}
              aria-current={currentPage === 'home' ? 'page' : undefined}
              className={navLinkClass(currentPage === 'home')}
            >
              Home
            </button>
            <button
              onClick={() => onNavigate('products')}
              aria-current={currentPage === 'products' ? 'page' : undefined}
              className={navLinkClass(currentPage === 'products')}
            >
              Products
            </button>
            <button
              onClick={openCart}
              aria-label={`Open cart, ${itemCount} items`}
              className="relative flex h-10 w-10 items-center justify-center rounded-md text-slate-700 transition-colors hover:bg-slate-50"
            >
              <ShoppingCart className="h-5 w-5" />
              {itemCount > 0 && (
                <span className="absolute right-0 top-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-sky-600 px-1 text-[11px] font-bold text-white">
                  {itemCount}
                </span>
              )}
            </button>
            <button
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              aria-expanded={menuOpen}
              className="flex h-10 w-10 items-center justify-center rounded-md text-slate-700 transition-colors hover:bg-slate-50"
            >
              <Menu className="h-5 w-5" />
            </button>
          </nav>

          <nav className="hidden min-w-0 items-center gap-1 overflow-x-auto md:flex">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                aria-current={currentPage === item.id ? 'page' : undefined}
                className={navLinkClass(currentPage === item.id)}
              >
                {item.label}
              </button>
            ))}

            <button
              onClick={() => navigateToPage('ai-doctor')}
              aria-current={currentPage === 'ai-doctor' ? 'page' : undefined}
              className={cn(
                'flex flex-shrink-0 items-center gap-1.5 rounded-md px-3 py-2 text-sm font-semibold transition-colors',
                currentPage === 'ai-doctor'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100',
              )}
            >
              <Bot className="h-4 w-4" />
              AI Doctor
              <span className="rounded-full bg-sky-600 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                Free
              </span>
            </button>

            <button
              onClick={() => navigateToPage('messages')}
              aria-label={`Messages, ${totalUnread} unread`}
              aria-current={currentPage === 'messages' ? 'page' : undefined}
              className={cn('relative flex flex-shrink-0 items-center gap-1.5', navLinkClass(currentPage === 'messages'))}
            >
              <MessageCircle className="h-4 w-4" />
              Messages
              {totalUnread > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-500 px-1.5 text-xs font-bold text-white">
                  {totalUnread}
                </span>
              )}
            </button>

            <button
              onClick={openCart}
              aria-label={`Open cart, ${itemCount} items`}
              className="relative flex flex-shrink-0 items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
            >
              <ShoppingCart className="h-4 w-4" />
              Cart
              {itemCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-sky-600 px-1.5 text-xs font-bold text-white">
                  {itemCount}
                </span>
              )}
            </button>

            <button
              onClick={() => onNavigate('profile')}
              aria-current={currentPage === 'profile' ? 'page' : undefined}
              className={navLinkClass(currentPage === 'profile')}
            >
              Profile
            </button>

            <button
              onClick={() => onNavigate('doctor-dashboard')}
              aria-current={currentPage === 'doctor-dashboard' ? 'page' : undefined}
              className={cn('relative flex flex-shrink-0 items-center gap-1.5', navLinkClass(currentPage === 'doctor-dashboard'))}
            >
              <Stethoscope className="h-4 w-4" />
              Bookings
              {doctorAlerts > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 text-xs font-bold text-white">
                  {doctorAlerts}
                </span>
              )}
            </button>
          </nav>
        </div>
      </header>

      <MobileMenuDrawer open={menuOpen} onClose={() => setMenuOpen(false)} onNavigate={onNavigate} />
      <MobileBottomNav currentPage={currentPage} unread={totalUnread} doctorAlerts={doctorAlerts} onNavigate={onNavigate} />
    </>
  );
}
