// App.jsx
import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import NavBar from "./components/NavBar";
import Footer from "./components/Footer";
import AuthModal from "./components/auth/AuthModal";
import OrderModal from "./components/products/OrderModal";
import ScrollToTop from "./components/ScrollToTop";
import { LoadingState } from "./components/ui/StateViews";
import HomePage from "./pages/HomePage";
import { useSessionSync } from "./hooks/useAuth";
import { useThemeStore } from "./store/useThemeStore";

// Home is the landing page and stays in the main bundle; every other page is
// split into its own chunk and loaded on demand.
const ProductPage = lazy(() => import("./pages/ProductPage"));
const TrackOrderPage = lazy(() => import("./pages/TrackOrderPage"));
const MessagesPage = lazy(() => import("./pages/MessagesPage"));
const AboutPage = lazy(() => import("./pages/AboutPage"));
const ServicesPage = lazy(() => import("./pages/ServicesPage"));
const ContactPage = lazy(() => import("./pages/ContactPage"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage"));

function App() {
  const theme = useThemeStore((state) => state.theme);
  useSessionSync();

  return (
    <div className="min-h-screen bg-base-200 transition-colors duration-300 flex flex-col" data-theme={theme}>
      <ScrollToTop />
      <NavBar />
      <Suspense fallback={<LoadingState className="flex-1 min-h-[50vh]" />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/product/:id" element={<ProductPage />} />
          <Route path="/track-order" element={<TrackOrderPage />} />
          <Route path="/messages" element={<MessagesPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
      <Footer />
      <AuthModal />
      <OrderModal />
      <Toaster position="top-center" toastOptions={{ duration: 3500 }} />
    </div>
  );
}

export default App;
