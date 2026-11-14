import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { AuthProvider } from "./context/AuthContext.jsx";
import { GuestRoute, ProtectedRoute } from "./routes/ProtectedRoute.jsx";
import DashboardEntry from "./routes/DashboardEntry.jsx";
import ToastProvider from "./components/common/ToastProvider.jsx";
import Login from "./pages/auth/Login.jsx";
import Signup from "./pages/auth/Signup.jsx";
import ForgotPassword from "./pages/auth/ForgotPassword.jsx";
import ResetPassword from "./pages/auth/ResetPassword.jsx";
import AdminDashboard from "./pages/admin/AdminDashboard.jsx";
import CustomerManagement from "./pages/admin/CustomerManagement.jsx";
import BodyMeasurements from "./pages/admin/BodyMeasurements.jsx";
import FabricManagement from "./pages/admin/FabricManagement.jsx";
import MyMeasurements from "./pages/customer/MyMeasurements.jsx";
import FabricCatalog from "./pages/customer/FabricCatalog.jsx";
import MyFabrics from "./pages/customer/MyFabrics.jsx";

export default function App() {
  const location = useLocation();

  return (
    <AuthProvider>
      <ToastProvider />
      <AnimatePresence mode="wait">
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
        >
          <Routes location={location}>
            <Route element={<GuestRoute />}>
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password/:token" element={<ResetPassword />} />
            </Route>

            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<DashboardEntry />} />
              <Route path="/my-measurements" element={<MyMeasurements />} />
              <Route path="/fabrics" element={<FabricCatalog />} />
              <Route path="/my-fabrics" element={<MyFabrics />} />
            </Route>

            <Route element={<ProtectedRoute roles={["admin"]} />}>
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/customers" element={<CustomerManagement />} />
              <Route path="/admin/measurements" element={<BodyMeasurements />} />
              <Route path="/admin/fabrics" element={<FabricManagement />} />
            </Route>

            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </motion.div>
      </AnimatePresence>
    </AuthProvider>
  );
}
