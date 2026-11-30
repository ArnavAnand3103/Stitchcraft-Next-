"use client";

import { useState } from "react";
import { Menu, Scissors } from "lucide-react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import Sidebar, { NAV_ITEMS } from "./Sidebar";
import { useAuth } from "../providers/AuthProvider";
import NotificationBell from "../notifications/NotificationBell";

export default function DashboardLayout({ children, defaultTab = "dashboard" }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  // Derive active tab synchronously from the current pathname
  const activeTab = (() => {
    if (pathname.startsWith("/admin/customers")) return "customers";
    if (pathname.startsWith("/admin/measurements") || pathname.startsWith("/my-measurements")) return "measurements";
    if (pathname.startsWith("/admin/fabrics") || pathname.startsWith("/fabrics") || pathname.startsWith("/my-fabrics")) return "fabrics";
    if (pathname.startsWith("/admin/bookings") || pathname.startsWith("/my-bookings") || pathname.startsWith("/book-stitch")) return "bookings";
    if (pathname.startsWith("/admin/trials") || pathname.startsWith("/my-trials") || pathname.startsWith("/schedule-trial")) return "trials";
    if (pathname.startsWith("/admin/orders") || pathname.startsWith("/my-orders")) return "orders";
    if (pathname.startsWith("/admin/payments") || pathname.startsWith("/my-payments") || pathname.startsWith("/make-payment")) return "payments";
    if (pathname.startsWith("/admin/reports")) return "analytics";
    if (pathname.startsWith("/profile")) return "settings";
    if (pathname.startsWith("/notifications") || pathname.startsWith("/admin/notifications")) return "notifications";
    if (pathname.startsWith("/admin") || pathname.startsWith("/dashboard")) return "dashboard";
    return defaultTab || "dashboard";
  })();

  const handleTabSelect = (tabId) => {
    const isManager = user?.role === "admin" || user?.role === "tailor";

    if (tabId === "customers") {
      if (isManager) router.push("/admin/customers");
    } else if (tabId === "measurements") {
      router.push(isManager ? "/admin/measurements" : "/my-measurements");
    } else if (tabId === "fabrics") {
      router.push(isManager ? "/admin/fabrics" : "/fabrics");
    } else if (tabId === "bookings") {
      router.push(isManager ? "/admin/bookings" : "/my-bookings");
    } else if (tabId === "trials") {
      router.push(isManager ? "/admin/trials" : "/my-trials");
    } else if (tabId === "orders") {
      router.push(isManager ? "/admin/orders" : "/my-orders");
    } else if (tabId === "payments") {
      router.push(isManager ? "/admin/payments" : "/my-payments");
    } else if (tabId === "analytics") {
      if (isManager) router.push("/admin/reports");
    } else if (tabId === "settings") {
      router.push("/profile");
    } else if (tabId === "notifications") {
      router.push(isManager ? "/admin/notifications" : "/notifications");
    } else if (tabId === "dashboard") {
      router.push(isManager ? "/admin" : "/dashboard");
    }
  };

  const currentNav = NAV_ITEMS.find((item) => item.id === activeTab);

  return (
    <div className="flex min-h-screen bg-[#F8F6F2]">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={handleTabSelect}
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />

      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-line bg-white/95 px-4 backdrop-blur-md sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation sidebar"
              className="rounded-lg p-2 text-espresso hover:bg-ivory md:hidden"
            >
              <Menu size={20} />
            </button>
            <div className="flex items-center gap-2">
              <span className="hidden font-serif text-lg font-bold text-espresso sm:inline">
                {currentNav ? currentNav.label : "Dashboard"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-full border border-champagne/40 bg-champagne/10 px-3 py-1 text-xs font-medium text-espresso sm:inline-flex">
              <Scissors size={13} className="text-champagne" />
              <span>Bespoke Atelier</span>
            </div>

            <NotificationBell />

            {user && (
              <Link
                href="/profile"
                className="flex items-center gap-2 rounded-full border border-line p-1 hover:border-champagne transition-colors"
                title="Profile & Settings"
              >
                <div className="grid h-8 w-8 place-items-center rounded-full bg-blue-600 text-xs font-semibold text-white">
                  {user.name ? user.name.charAt(0).toUpperCase() : "U"}
                </div>
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
