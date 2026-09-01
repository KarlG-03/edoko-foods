import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { TooltipProvider } from '@repo/ui';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { CartProvider } from '@/stores/cart';
import { PublicLayout } from '@/components/PublicLayout';
import { LandingPage } from '@/pages/LandingPage';
import { MenuPage } from '@/pages/MenuPage';
import { OrderPage } from '@/pages/OrderPage';
import { OrderSuccessPage } from '@/pages/OrderSuccessPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { useThemeColorMeta } from '@/hooks/useThemeColorMeta';

function AppEffects() {
  useThemeColorMeta();
  return null;
}

export function App() {
  return (
    <ThemeProvider>
      <TooltipProvider delayDuration={300}>
        <CartProvider>
          <BrowserRouter>
            <AppEffects />
            <Routes>
              <Route element={<PublicLayout />}>
                <Route path="/" element={<LandingPage />} />
                <Route path="/menu" element={<MenuPage />} />
                <Route path="/order" element={<OrderPage />} />
                <Route path="/order/success" element={<OrderSuccessPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </CartProvider>
      </TooltipProvider>
    </ThemeProvider>
  );
}
