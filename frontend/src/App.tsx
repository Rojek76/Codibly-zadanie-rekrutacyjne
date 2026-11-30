import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { I18nProvider } from './i18n/I18nProvider';
import { Loading } from './components/StatusMessage';

// each page is a separate chunk, so the charting library isn't downloaded on the reservations page and vice versa
const EnergyPage = lazy(() => import('./pages/EnergyPage'));
const ReservationsPage = lazy(() => import('./pages/ReservationsPage'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export default function App() {
  return (
    <I18nProvider>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route
                index
                element={
                  <Suspense fallback={<Loading />}>
                    <EnergyPage />
                  </Suspense>
                }
              />
              <Route
                path="reservations"
                element={
                  <Suspense fallback={<Loading />}>
                    <ReservationsPage />
                  </Suspense>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </QueryClientProvider>
    </I18nProvider>
  );
}
