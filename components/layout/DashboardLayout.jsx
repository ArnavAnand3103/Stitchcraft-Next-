"use client";

import { useState, useEffect } from "react";
import { Menu, Bell, Scissors } from "lucide-react";
import { useRouter, usePathname } from "next/navigation";
import Sidebar, { NAV_ITEMS } from "./Sidebar";
import ModuleView from "../dashboard/ModuleView";
import { useAuth } from "../providers/AuthProvider";

export default function DashboardLayout({ children, defaultTab = "dashboard" }) {
  const [activeTab, setActiveTab] = useState(defaultTab);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (pathname === "/admin/customers") {
      setActiveTab("customers");
    } else if (
      pathname === "/admin/measurements" ||
      pathname === "/my-measurements"
    ) {
      setActiveTab("measurements");
    } else if (
      pathname === "/admin/fabrics" ||
      pathname === "/fabrics" ||
      pathname === "/my-fabrics"
    ) {
      setActiveTab("fabrics");
    } else if (defaultTab) {
      setActiveTab(defaultTab);
    }
  }, [pathname, defaultTab]);

  const handleTabSelect = (tabId) => {
    setActiveTab(tabId);
    if (tabId === "customers") {
      if (user?.role === "admin") {
        router.push("/admin/customers");
      }
    } else if (tabId === "measurements") {
      if (user?.role === "admin") {
        router.push("/admin/measurements");
      } else {
        router.push("/my-measurements");
      }
    } else if (tabId === "fabrics") {
      if (user?.role === "admin") {
        router.push("/admin/fabrics");
      } else {
        router.push("/fabrics");
      }
    } else if (tabId === "dashboard") {
      router.push(user?.role === "admin" ? "/admin" : "/dashboard");
    } else if (
      pathname.startsWith("/admin/") ||
      pathname === "/my-measurements" ||
      pathname === "/fabrics" ||
      pathname === "/my-fabrics"
    ) {
      router.push(user?.role === "admin" ? "/admin" : "/dashboard");
    }
  };

  const isDedicatedAdminPage =
    pathname === "/admin/customers" ||
    pathname === "/admin/measurements" ||
    pathname === "/my-measurements" ||
    pathname === "/admin/fabrics" ||
    pathname === "/fabrics" ||
    pathname === "/my-fabrics";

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

            <button
              type="button"
              onClick={() => handleTabSelect("notifications")}
              aria-label="View notifications"
              className="relative rounded-full p-2 text-espresso hover:bg-ivory transition-colors"
            >
              <Bell size={18} />
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-blue-600 ring-2 ring-white" />
            </button>

            {user && (
              <button
                type="button"
                onClick={() => handleTabSelect("settings")}
                className="flex items-center gap-2 rounded-full border border-line p-1 hover:border-champagne transition-colors"
              >
                <div className="grid h-8 w-8 place-items-center rounded-full bg-blue-600 text-xs font-semibold text-white">
                  {user.name ? user.name.charAt(0).toUpperCase() : "U"}
                </div>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-8 max-w-7xl w-full mx-auto">
          {activeTab === "dashboard" || isDedicatedAdminPage ? (
            children
          ) : (
            <ModuleView tab={activeTab} user={user} />
          )}
        </main>
      </div>
    </div>
  );
}
