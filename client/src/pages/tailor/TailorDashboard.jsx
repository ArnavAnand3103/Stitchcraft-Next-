import { useEffect } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import DashboardLayout from "../../components/layout/DashboardLayout.jsx";
import WelcomeSection from "../../components/dashboard/WelcomeSection.jsx";
import AccountInfoCard from "../../components/dashboard/AccountInfoCard.jsx";
import ProfileCard from "../../components/dashboard/ProfileCard.jsx";
import TailorStatusCard from "../../components/dashboard/TailorStatusCard.jsx";
import { ROLE_LABELS, STATUS_LABELS, formatDate } from "../../utils/accountLabels.js";

export default function TailorDashboard() {
  const { user, refreshUser } = useAuth();

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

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
        <TailorStatusCard approvalStatus={user.approvalStatus} />
      </div>

      <div className="mt-8">
        <ProfileCard user={user} />
      </div>
    </DashboardLayout>
  );
}
