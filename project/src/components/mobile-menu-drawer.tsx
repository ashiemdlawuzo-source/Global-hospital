import { useEffect } from 'react';
import { Globe, HeartPulse, Info, Pill, ShoppingCart, X, CalendarClock, Package, Stethoscope, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useCart } from '@/lib/use-cart';
import { useActorId } from '@/lib/actor';
import { useDoctorDashboardBadge } from '@/lib/use-doctor-dashboard-badge';

interface MobileMenuDrawerProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (page: string) => void;
}

export function MobileMenuDrawer({ open, onClose, onNavigate }: MobileMenuDrawerProps) {
  const { itemCount, openCart } = useCart();
  const actorId = useActorId();
  const { count: doctorAlerts } = useDoctorDashboardBadge(actorId);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const goTo = (page: string) => {
    onClose();
    onNavigate(page);
  };

  const showCart = () => {
    onClose();
    openCart();
  };

  const showAbout = () => {
    onClose();
    requestAnimationFrame(() => {
      document.getElementById('site-footer')?.scrollIntoView({ behavior: 'smooth' });
    });
  };

  const items: { label: string; icon: LucideIcon; action: () => void; badge?: string; alerts?: number }[] = [
    { label: 'Products', icon: Pill, action: () => goTo('products') },
    { label: 'Countries', icon: Globe, action: () => goTo('countries') },
    { label: 'Services', icon: HeartPulse, action: () => goTo('services') },
    { label: 'Cart', icon: ShoppingCart, action: showCart, badge: itemCount > 0 ? String(itemCount) : undefined },
    { label: 'My Bookings', icon: CalendarClock, action: () => goTo('my-bookings') },
    { label: 'My Orders', icon: Package, action: () => goTo('my-orders') },
    { label: 'Doctor Dashboard', icon: Stethoscope, action: () => goTo('doctor-dashboard'), alerts: doctorAlerts },
    { label: 'About', icon: Info, action: showAbout },
  ];

  return (
    <div className={cn('fixed inset-0 z-[60] md:hidden', !open && 'pointer-events-none')} aria-hidden={!open}>
      <div
        onClick={onClose}
        className={cn(
          'absolute inset-0 bg-slate-900/50 transition-opacity duration-300',
          open ? 'opacity-100' : 'opacity-0',
        )}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        className={cn(
          'absolute right-0 top-0 flex h-full w-72 max-w-[85vw] flex-col bg-white shadow-2xl transition-transform duration-300 ease-out',
          open ? 'translate-x-0' : 'translate-x-full',
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
          <span className="text-lg font-bold text-slate-900">Menu</span>
          <button
            onClick={onClose}
            aria-label="Close menu"
            className="flex h-10 w-10 items-center justify-center rounded-md text-slate-600 transition-colors hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto p-3">
          {items.map((item) => (
            <button
              key={item.label}
              onClick={item.action}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-3.5 text-left text-base font-medium text-slate-800 transition-colors hover:bg-slate-50"
            >
              <item.icon className="h-5 w-5 text-sky-600" />
              <span className="relative flex-1">
                {item.label}
                {item.alerts !== undefined && item.alerts > 0 && (
                  <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[9px] font-bold text-white">
                    {item.alerts}
                  </span>
                )}
              </span>
              {item.badge && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-sky-600 px-1.5 text-xs font-bold text-white">
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </nav>
      </aside>
    </div>
  );
}
