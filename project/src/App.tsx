import { useEffect, type ReactNode } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { CartProvider } from '@/lib/cart-context';
import { navigateToPage, pageFromPath } from '@/lib/navigate';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { CartDrawer } from '@/components/cart-drawer';
import { Hero } from '@/components/hero';
import { HomeFeaturedMedicines } from '@/components/home-featured-medicines';
import { HomeTopDoctors } from '@/components/home-top-doctors';
import { HomePharmacies } from '@/components/home-pharmacies';
import { AiDoctorBanner, PiBanner } from '@/components/home-banners';
import { FeatureHighlights } from '@/components/feature-highlights';
import { ServiceCards } from '@/components/service-cards';
import { ProductsPage } from '@/pages/products';
import { ProductDetailPage } from '@/pages/product-detail';
import { DoctorsPage } from '@/pages/doctors';
import { CountriesPage } from '@/pages/countries';
import { MessagesPage } from '@/pages/messages';
import { ProfilePage } from '@/pages/profile';
import { AiDoctorPage } from '@/pages/ai-doctor';
import { RegisterDoctorPage } from '@/pages/register-doctor';
import { RegisterPharmacyPage } from '@/pages/register-pharmacy';
import { PrivacyPolicy } from '@/pages/PrivacyPolicy';
import { TermsOfService } from '@/pages/TermsOfService';
import { MyBookingsPage } from '@/pages/my-bookings';
import { MyOrdersPage } from '@/pages/my-orders';
import { DoctorDashboardPage } from '@/pages/doctor-dashboard';

interface SiteLayoutProps {
  page: string;
  children: ReactNode;
}

function SiteLayout({ page, children }: SiteLayoutProps) {
  return (
    <CartProvider>
      <div className="min-h-screen bg-white">
        <SiteHeader currentPage={page} onNavigate={navigateToPage} />
        <main className="pb-20 md:pb-0">{children}</main>
        <SiteFooter />
        <CartDrawer />
      </div>
    </CartProvider>
  );
}

function AppPages() {
  const { pathname } = useLocation();
  const page = pageFromPath(pathname);
  const productMatch = pathname.match(/^\/products\/([0-9a-fA-F-]{36})$/);
  const productId = productMatch ? productMatch[1] : '';

  return (
    <SiteLayout page={page === 'product-detail' ? 'products' : page}>
      {page === 'home' && (
        <>
          <Hero onNavigate={navigateToPage} />
          <HomeFeaturedMedicines onNavigate={navigateToPage} />
          <PiBanner onNavigate={navigateToPage} />
          <HomeTopDoctors onNavigate={navigateToPage} />
          <AiDoctorBanner onNavigate={navigateToPage} />
          <HomePharmacies onNavigate={navigateToPage} />
          <FeatureHighlights onNavigate={navigateToPage} />
          <ServiceCards onNavigate={navigateToPage} />
        </>
      )}
      {page === 'services' && <ServiceCards onNavigate={navigateToPage} />}
      {page === 'products' && <ProductsPage />}
      {page === 'product-detail' && <ProductDetailPage productId={productId} />}
      {page === 'doctors' && <DoctorsPage />}
      {page === 'countries' && <CountriesPage />}
      {page === 'messages' && <MessagesPage />}
      {page === 'profile' && <ProfilePage />}
      {page === 'ai-doctor' && <AiDoctorPage />}
      {page === 'register-doctor' && <RegisterDoctorPage />}
      {page === 'register-pharmacy' && <RegisterPharmacyPage />}
      {page === 'my-bookings' && <MyBookingsPage />}
      {page === 'my-orders' && <MyOrdersPage />}
      {page === 'doctor-dashboard' && <DoctorDashboardPage />}
    </SiteLayout>
  );
}

function App() {
  useEffect(() => {
    const init = async () => {
      try {
        if (window.Pi) {
          await window.Pi.init({ version: '2.0', sandbox: true });
          console.log('Pi SDK initialized');
        } else {
          console.log('Pi SDK not found - app must run in Pi Browser');
        }
      } catch (err) {
        console.error('Pi SDK init failed:', err);
      }
    };
    init();
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/privacy" element={<SiteLayout page="privacy"><PrivacyPolicy /></SiteLayout>} />
        <Route path="/terms" element={<SiteLayout page="terms"><TermsOfService /></SiteLayout>} />
        <Route path="*" element={<AppPages />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
