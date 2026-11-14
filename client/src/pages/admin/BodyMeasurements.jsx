import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Ruler,
  Users,
  Clock,
  Plus,
  Search,
  Filter,
  RotateCcw,
  AlertTriangle,
  ShieldAlert,
} from "lucide-react";
import toast from "react-hot-toast";
import DashboardLayout from "../../components/layout/DashboardLayout.jsx";
import MeasurementTable from "../../components/measurements/MeasurementTable.jsx";
import MeasurementForm from "../../components/measurements/MeasurementForm.jsx";
import MeasurementDetails from "../../components/measurements/MeasurementDetails.jsx";
import measurementService from "../../services/measurementService.js";
import { getErrorMessage } from "../../services/api.js";
import { useAuth } from "../../context/AuthContext.jsx";

const GARMENT_FILTER_OPTIONS = [
  "All",
  "Shirt",
  "T-Shirt",
  "Trouser",
  "Jeans",
  "Kurta",
  "Suit",
  "Blouse",
  "Dress",
  "Other",
];

export default function BodyMeasurements() {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Non-admins: redirect to their own measurements page
  if (user && user.role !== "admin") {
    navigate("/my-measurements", { replace: true });
    return null;
  }

  const [measurements, setMeasurements] = useState([]);
  const [stats, setStats] = useState({
    totalMeasurements: 0,
    totalCustomersMeasured: 0,
    recentMeasurements: 0,
  });
  const [search, setSearch] = useState("");
  const [garmentFilter, setGarmentFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);

  // Modals state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [viewingRecord, setViewingRecord] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Fetch statistics
  const fetchStats = useCallback(async () => {
    try {
      setStatsLoading(true);
      const data = await measurementService.getStats();
      setStats(data);
    } catch (err) {
      console.error("Failed to load measurement stats:", err);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  // Fetch measurements with search and garment filter
  const fetchMeasurements = useCallback(async (query = "", garment = "All") => {
    try {
      setLoading(true);
      const params = {};
      if (query.trim()) params.search = query.trim();
      if (garment && garment !== "All") params.garmentType = garment;

      const data = await measurementService.getMeasurements(params);
      setMeasurements(data.measurements || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load — only fetch if admin is confirmed
  useEffect(() => {
    if (user?.role === "admin") {
      fetchStats();
      fetchMeasurements("", "All");
    }
  }, [fetchStats, fetchMeasurements, user]);

  // Debounced search & filter reload
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchMeasurements(search, garmentFilter);
    }, 300);
    return () => clearTimeout(timer);
  }, [search, garmentFilter, fetchMeasurements]);

  // Success handler for Add / Edit
  const handleFormSuccess = () => {
    fetchMeasurements(search, garmentFilter);
    fetchStats();
  };

  // Delete handler
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setIsDeleting(true);
      const res = await measurementService.deleteMeasurement(deleteTarget._id);
      toast.success(res.message || "Measurement record deleted successfully");
      setDeleteTarget(null);
      fetchMeasurements(search, garmentFilter);
      fetchStats();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <DashboardLayout defaultTab="measurements">
      <div className="space-y-8">
        {/* Header Section */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-serif text-3xl font-bold tracking-tight text-espresso sm:text-4xl">
              Body Measurements
            </h1>
            <p className="mt-1 text-sm text-muted">
              Manage customer measurements and keep their fitting details organized.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingRecord(null);
              setIsFormOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-blue-600/25 transition-all hover:bg-blue-700 hover:shadow-lg active:scale-[0.99]"
          >
            <Plus size={18} />
            <span>Add Measurements</span>
          </button>
        </div>

        {/* 3 Statistic Cards */}
        <div className="grid gap-5 sm:grid-cols-3">
          {/* Total Measurement Records */}
          <div className="rounded-2xl border border-line bg-white p-6 shadow-soft transition-all hover:border-champagne">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                Total Measurement Records
              </span>
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-champagne/15 text-espresso">
                <Ruler size={20} className="text-champagne" />
              </div>
            </div>
            <p className="mt-3 font-serif text-3xl font-bold text-espresso">
              {statsLoading ? "—" : stats.totalMeasurements}
            </p>
            <p className="mt-1 text-xs text-muted">Fitted garment profiles</p>
          </div>

          {/* Total Customers Measured */}
          <div className="rounded-2xl border border-line bg-white p-6 shadow-soft transition-all hover:border-champagne">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                Total Customers Measured
              </span>
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-600">
                <Users size={20} />
              </div>
            </div>
            <p className="mt-3 font-serif text-3xl font-bold text-espresso">
              {statsLoading ? "—" : stats.totalCustomersMeasured}
            </p>
            <p className="mt-1 text-xs text-muted">Unique patrons with fitting specs</p>
          </div>

          {/* Recent Measurements */}
          <div className="rounded-2xl border border-line bg-white p-6 shadow-soft transition-all hover:border-champagne">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                Recent Measurements
              </span>
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
                <Clock size={20} />
              </div>
            </div>
            <p className="mt-3 font-serif text-3xl font-bold text-espresso">
              {statsLoading ? "—" : stats.recentMeasurements}
            </p>
            <p className="mt-1 text-xs text-muted">Recorded in the last 30 days</p>
          </div>
        </div>

        {/* Search, Filter & Actions Bar */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search
                size={18}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
              />
              <input
                type="text"
                placeholder="Search by customer name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-xl border border-line bg-white py-2.5 pl-10 pr-4 text-sm text-espresso outline-none transition-all placeholder:text-muted focus:border-champagne focus:shadow-soft"
              />
            </div>

            {/* Garment Type Filter Dropdown */}
            <div className="flex items-center gap-2">
              <Filter size={16} className="text-muted hidden sm:inline" />
              <select
                value={garmentFilter}
                onChange={(e) => setGarmentFilter(e.target.value)}
                className="rounded-xl border border-line bg-white px-3.5 py-2.5 text-xs font-medium text-espresso outline-none transition-all focus:border-champagne"
              >
                {GARMENT_FILTER_OPTIONS.map((g) => (
                  <option key={g} value={g}>
                    {g === "All" ? "All Garment Types" : g}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Refresh Button */}
          <button
            type="button"
            onClick={() => {
              fetchMeasurements(search, garmentFilter);
              fetchStats();
            }}
            title="Refresh list"
            className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-3.5 py-2.5 text-xs font-medium text-espresso hover:bg-ivory transition-colors self-start sm:self-auto"
          >
            <RotateCcw size={14} className="text-muted" />
            <span>Refresh</span>
          </button>
        </div>

        {/* Measurements Table */}
        <MeasurementTable
          measurements={measurements}
          loading={loading}
          onView={(record) => setViewingRecord(record)}
          onEdit={(record) => {
            setEditingRecord(record);
            setIsFormOpen(true);
          }}
          onDelete={(record) => setDeleteTarget(record)}
        />
      </div>

      {/* Add / Edit Measurement Form Modal */}
      <MeasurementForm
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingRecord(null);
        }}
        initialData={editingRecord}
        onSuccess={handleFormSuccess}
      />

      {/* View Measurement Details Modal */}
      <MeasurementDetails
        measurement={viewingRecord}
        isOpen={Boolean(viewingRecord)}
        onClose={() => setViewingRecord(null)}
      />

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-espresso/40 backdrop-blur-sm transition-opacity"
            onClick={() => !isDeleting && setDeleteTarget(null)}
          />
          <div className="relative w-full max-w-md rounded-2xl border border-line bg-white p-6 shadow-2xl z-10">
            <div className="flex items-center gap-3">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-600">
                <AlertTriangle size={22} />
              </div>
              <div>
                <h3 className="font-serif text-lg font-bold text-espresso">
                  Delete Measurement Record
                </h3>
                <p className="text-xs text-muted">This action cannot be undone.</p>
              </div>
            </div>

            <p className="mt-4 text-sm text-espresso">
              Are you sure you want to permanently delete the{" "}
              <span className="font-semibold">{deleteTarget.garmentType}</span>{" "}
              fitting record for{" "}
              <span className="font-semibold">
                {deleteTarget.customerId?.name || "this customer"}
              </span>{" "}
              from the database?
            </p>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={isDeleting}
                className="rounded-xl border border-line px-4 py-2 text-sm font-medium text-espresso hover:bg-ivory transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-rose-700 transition-colors disabled:opacity-50"
              >
                {isDeleting ? (
                  <>
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <span>Delete Record</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
