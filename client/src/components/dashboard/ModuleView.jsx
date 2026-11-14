import {
  Users,
  Ruler,
  Layers,
  CalendarCheck,
  CalendarClock,
  PackageCheck,
  CreditCard,
  Bell,
  BarChart3,
  Settings,
  ShieldAlert,
  ArrowRight,
  Clock,
} from "lucide-react";
import { Link } from "react-router-dom";

export default function ModuleView({ tab, user }) {
  if (tab === "customers") {
    if (user?.role === "admin") {
      return (
        <div className="rounded-2xl border border-line bg-white p-8 shadow-soft text-center max-w-xl mx-auto space-y-4">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-blue-50 text-blue-600">
            <Users size={28} />
          </div>
          <h2 className="font-serif text-2xl font-bold text-espresso">Live Customer Directory</h2>
          <p className="text-sm text-muted">
            The complete Customer Management module with live MongoDB integration is ready.
          </p>
          <div className="pt-2">
            <Link
              to="/admin/customers"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors"
            >
              <span>Open Customer Management</span>
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      );
    }

    return (
      <div className="rounded-2xl border border-line bg-white p-8 shadow-soft text-center max-w-xl mx-auto space-y-4">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-amber-50 text-amber-600">
          <ShieldAlert size={28} />
        </div>
        <h2 className="font-serif text-2xl font-bold text-espresso">Administrator Access Required</h2>
        <p className="text-sm text-muted">
          Customer directory management is restricted to authorized Atelier Administrators. Please sign in with an administrator account to view or manage customer records.
        </p>
      </div>
    );
  }

  if (tab === "measurements") {
    if (user?.role === "admin") {
      return (
        <div className="rounded-2xl border border-line bg-white p-8 shadow-soft text-center max-w-xl mx-auto space-y-4">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-champagne/15 text-espresso">
            <Ruler size={28} className="text-champagne" />
          </div>
          <h2 className="font-serif text-2xl font-bold text-espresso">Live Body Measurements</h2>
          <p className="text-sm text-muted">
            The complete Body Measurements module with fitting dimensions in centimeters is ready.
          </p>
          <div className="pt-2">
            <Link
              to="/admin/measurements"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors"
            >
              <span>Open Body Measurements</span>
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      );
    }

    // Customer / tailor: go to their own measurements page
    return (
      <div className="rounded-2xl border border-line bg-white p-8 shadow-soft text-center max-w-xl mx-auto space-y-4">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-champagne/15">
          <Ruler size={28} className="text-champagne" />
        </div>
        <h2 className="font-serif text-2xl font-bold text-espresso">My Body Measurements</h2>
        <p className="text-sm text-muted">
          Save your fitting measurements so the tailor can prepare your garments perfectly.
          Your measurements are private and visible only to you and the admin.
        </p>
        <div className="pt-2">
          <Link
            to="/my-measurements"
            className="inline-flex items-center gap-2 rounded-xl bg-[#B89A68] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#a0885a] transition-colors"
          >
            <span>View & Edit My Measurements</span>
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    );
  }

  if (tab === "fabrics") {
    if (user?.role === "admin") {
      return (
        <div className="rounded-2xl border border-line bg-white p-8 shadow-soft text-center max-w-xl mx-auto space-y-4">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-blue-50 text-blue-600">
            <Layers size={28} />
          </div>
          <h2 className="font-serif text-2xl font-bold text-espresso">Live Fabric Management</h2>
          <p className="text-sm text-muted">
            The complete Fabric Inventory module with MongoDB stock tracking and pricing is ready.
          </p>
          <div className="pt-2">
            <Link
              to="/admin/fabrics"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors"
            >
              <span>Open Fabric Management</span>
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      );
    }

    return (
      <div className="rounded-2xl border border-line bg-white p-8 shadow-soft text-center max-w-xl mx-auto space-y-4">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-champagne/15 text-espresso">
          <Layers size={28} className="text-champagne" />
        </div>
        <h2 className="font-serif text-2xl font-bold text-espresso">Curated Fabric Collection</h2>
        <p className="text-sm text-muted">
          Browse Egyptian cottons, mulberry silks, pure linens and select fabrics for your custom garments.
        </p>
        <div className="pt-2 flex flex-wrap justify-center gap-3">
          <Link
            to="/fabrics"
            className="inline-flex items-center gap-2 rounded-xl bg-champagne px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-champagne/90 transition-colors"
          >
            <span>Browse Fabric Catalog</span>
            <ArrowRight size={16} />
          </Link>
          <Link
            to="/my-fabrics"
            className="inline-flex items-center gap-2 rounded-xl border border-line px-5 py-3 text-sm font-semibold text-espresso hover:bg-ivory transition-colors"
          >
            <span>View My Selections</span>
          </Link>
        </div>
      </div>
    );
  }

  // Non-customer/measurement modules pending future phases
  const moduleNames = {
    bookings: "Stitch Booking",
    trials: "Trial Scheduling",
    orders: "Order Tracker",
    payments: "Payment Management",
    notifications: "Notifications",
    analytics: "Reports & Analytics",
    settings: "Profile & Settings",
  };

  const name = moduleNames[tab] || tab;

  return (
    <div className="rounded-2xl border border-line bg-white p-10 shadow-soft text-center max-w-lg mx-auto space-y-4">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-ivory text-champagne">
        <Clock size={28} />
      </div>
      <h2 className="font-serif text-2xl font-bold text-espresso">{name}</h2>
      <span className="inline-block rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
        Scheduled for Next Phase
      </span>
      <p className="text-sm text-muted">
        This module is currently in development. Database models, CRUD endpoints, and live interfaces will be added in upcoming phases.
      </p>
    </div>
  );
}
