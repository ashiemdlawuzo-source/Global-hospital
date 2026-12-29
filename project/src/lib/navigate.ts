import { useEffect, useState } from 'react';

export const PAGE_PATHS: Record<string, string> = {
  home: '/',
  services: '/services',
  products: '/products',
  doctors: '/doctors',
  countries: '/countries',
  messages: '/messages',
  profile: '/profile',
  'register-doctor': '/register-doctor',
  'register-pharmacy': '/register-pharmacy',
  'ai-doctor': '/ai-doctor',
  'my-bookings': '/my-bookings',
  'my-orders': '/my-orders',
  'doctor-dashboard': '/doctor-dashboard',
  privacy: '/privacy',
  terms: '/terms',
};

export function pageFromPath(pathname: string): string {
  if (/^\/products\/[0-9a-fA-F-]{36}$/.test(pathname)) return 'product-detail';
  return Object.keys(PAGE_PATHS).find((page) => PAGE_PATHS[page] === pathname) ?? 'home';
}

export function navigate(path: string): void {
  window.history.pushState({}, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

export function navigateToPage(page: string): void {
  navigate(PAGE_PATHS[page] ?? '/');
}

function readLocation() {
  return { pathname: window.location.pathname, search: window.location.search };
}

export function useLocation(): { pathname: string; search: string } {
  const [location, setLocation] = useState(readLocation);

  useEffect(() => {
    const sync = () => setLocation(readLocation());
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);

  return location;
}
