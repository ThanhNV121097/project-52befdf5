import { type ReactNode } from "react";
import { Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import ContactDock from "./components/ContactDock";
import { Motion } from "./motion";
import SiteFooter from "./components/SiteFooter";
import SiteHeader from "./components/SiteHeader";
import { useSession } from "./lib/session";
import About from "./pages/About";
import AdminFaqs from "./pages/AdminFaqs";
import AdminKinds from "./pages/AdminKinds";
import AdminOrder from "./pages/AdminOrder";
import AdminOrders from "./pages/AdminOrders";
import AdminOverview from "./pages/AdminOverview";
import AdminProduct from "./pages/AdminProduct";
import AdminProducts from "./pages/AdminProducts";
import AdminReviews from "./pages/AdminReviews";
import AdminSettings from "./pages/AdminSettings";
import AdminSignIn from "./pages/AdminSignIn";
import AdminSubscriptions from "./pages/AdminSubscriptions";
import AdminTeam from "./pages/AdminTeam";
import Bag from "./pages/Bag";
import Checkout from "./pages/Checkout";
import Contact from "./pages/Contact";
import Home from "./pages/Home";
import Order from "./pages/Order";
import Product from "./pages/Product";
import Shop from "./pages/Shop";
import Subscribe from "./pages/Subscribe";

/**
 * Two sites in one address: the roastery's shop, and the side the owner runs
 * it from. They do not share a shell: a customer's page sits inside the
 * page's measure above the cream footer; a management page sits in
 * <DashboardLayout>, which each of them brings with it.
 *
 * THE HOME PAGE DRAWS ITS OWN HEADER, lying across the top of the hero
 * photograph (pages/Home.tsx); on every other page it is the row above the
 * content.
 */
function Shell() {
  const home = useLocation().pathname === "/";
  return (
    <div className="min-h-screen overflow-x-clip bg-ground font-body text-ink">
      {/* The motion the owner chose, on every page (src/motion). */}
      <Motion />
      {!home && <SiteHeader />}
      <main className="mx-auto max-w-page px-[var(--gutter)]"><Outlet /></main>
      <SiteFooter />
      <ContactDock />
    </div>
  );
}

/** The management area's door, through the scaffold's own session. */
function SignedIn({ children }: { children: ReactNode }) {
  return useSession() ? <>{children}</> : <Navigate to="/admin/sign-in" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route path="/" element={<Home />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/shop/:id" element={<Product />} />
        <Route path="/bag" element={<Bag />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/order/:id" element={<Order />} />
        <Route path="/subscribe" element={<Subscribe />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
      </Route>
      <Route path="/admin/sign-in" element={<AdminSignIn />} />
      <Route path="/admin" element={<SignedIn><AdminOverview /></SignedIn>} />
      <Route path="/admin/orders" element={<SignedIn><AdminOrders /></SignedIn>} />
      <Route path="/admin/orders/:id" element={<SignedIn><AdminOrder /></SignedIn>} />
      <Route path="/admin/subscriptions" element={<SignedIn><AdminSubscriptions /></SignedIn>} />
      <Route path="/admin/products" element={<SignedIn><AdminProducts /></SignedIn>} />
      <Route path="/admin/products/:id" element={<SignedIn><AdminProduct /></SignedIn>} />
      <Route path="/admin/kinds" element={<SignedIn><AdminKinds /></SignedIn>} />
      <Route path="/admin/reviews" element={<SignedIn><AdminReviews /></SignedIn>} />
      <Route path="/admin/team" element={<SignedIn><AdminTeam /></SignedIn>} />
      <Route path="/admin/faqs" element={<SignedIn><AdminFaqs /></SignedIn>} />
      <Route path="/admin/settings" element={<SignedIn><AdminSettings /></SignedIn>} />
    </Routes>
  );
}
