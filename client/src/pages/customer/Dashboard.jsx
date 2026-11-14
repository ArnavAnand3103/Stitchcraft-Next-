import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Ruler, Layers, ArrowRight } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import DashboardLayout from "../../components/layout/DashboardLayout.jsx";
import WelcomeSection from "../../components/dashboard/WelcomeSection.jsx";
import AccountInfoCard from "../../components/dashboard/AccountInfoCard.jsx";
import ProfileCard from "../../components/dashboard/ProfileCard.jsx";
import LoadingSpinner from "../../components/common/LoadingSpinner.jsx";
import { ROLE_LABELS, STATUS_LABELS, formatDate } from "../../utils/accountLabels.js";

export default function CustomerDashboard() {
  const { user, refreshUser } = useAuth();

  // Pull fresh account data from GET /api/auth/me on entry.
  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  if (!user) {
    return (
      <div className="grid min-h-screen place-items-center bg-ivory">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  const cards = [
    { label: "Account Type", value: ROLE_LABELS[user.role] },
    { label: "Status", value: STATUS_LABELS[user.approvalStatus] },
    { label: "Member Since", value: formatDate(user.createdAt) },
  ];

  return (
    <DashboardLayout>
      <WelcomeSection name={user.name} />

      <div className="mt-8 grid gap-5 sm:grid-cols-3">
        {cards.map((c, i) => (
          <AccountInfoCard key={c.label} label={c.label} value={c.value} index={i} />
        ))}
      </div>

      <div className="mt-8">
        <ProfileCard user={user} />
      </div>

      {/* Quick Action: My Body Measurements */}
      <div className="mt-8 rounded-2xl border border-line bg-white p-6 shadow-soft transition-all hover:border-champagne">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="grid h-12 w-12 place-items-center rounded-xl bg-champagne/15 text-espresso">
              <Ruler size={24} className="text-champagne" />
            </div>
            <div>
              <h3 className="font-serif text-lg font-bold text-espresso">
                My Fitting & Body Measurements
              </h3>
              <p className="text-xs text-muted">
                Save and update your garment measurements for custom tailor fittings. Updates are visible to the atelier administrator.
              </p>
            </div>
          </div>
          <Link
            to="/my-measurements"
            className="inline-flex items-center gap-2 rounded-xl bg-champagne px-5 py-2.5 text-xs font-semibold text-white shadow-soft transition-all hover:bg-champagne/90 active:scale-[0.98] self-start sm:self-auto"
          >
            <span>Manage Measurements</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>

      {/* Quick Action: Fabric Selection */}
      <div className="mt-4 rounded-2xl border border-line bg-white p-6 shadow-soft transition-all hover:border-champagne">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="grid h-12 w-12 place-items-center rounded-xl bg-purple-50 text-purple-600">
              <Layers size={24} />
            </div>
            <div>
              <h3 className="font-serif text-lg font-bold text-espresso">
                Fabric Selection & Swatches
              </h3>
              <p className="text-xs text-muted">
                Browse our curated collection of Egyptian cottons, mulberry silks, and fine linens. Choose fabrics and lengths for your orders.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <Link
              to="/my-fabrics"
              className="inline-flex items-center gap-1.5 rounded-xl border border-line px-4 py-2.5 text-xs font-semibold text-muted hover:border-champagne hover:text-espresso transition-colors"
            >
              <span>My Fabrics</span>
            </Link>
            <Link
              to="/fabrics"
              className="inline-flex items-center gap-2 rounded-xl bg-espresso px-5 py-2.5 text-xs font-semibold text-white shadow-soft transition-all hover:bg-espresso/90 active:scale-[0.98]"
            >
              <span>Browse Fabrics</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
