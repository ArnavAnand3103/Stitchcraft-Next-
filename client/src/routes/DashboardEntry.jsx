import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import CustomerDashboard from "../pages/customer/Dashboard.jsx";
import TailorDashboard from "../pages/tailor/TailorDashboard.jsx";

export default function DashboardEntry() {
  const { user } = useAuth();
  if (user.role === "admin") return <Navigate to="/admin" replace />;
  if (user.role === "tailor") return <TailorDashboard />;
  return <CustomerDashboard />;
}
