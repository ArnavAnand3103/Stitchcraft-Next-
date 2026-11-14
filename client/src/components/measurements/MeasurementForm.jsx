import { useState, useEffect } from "react";
import { X, Ruler } from "lucide-react";
import toast from "react-hot-toast";
import customerService from "../../services/customerService.js";
import measurementService from "../../services/measurementService.js";
import { getErrorMessage } from "../../services/api.js";

const GARMENT_OPTIONS = [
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

const MEASUREMENT_INPUTS = [
  { key: "chest", label: "Chest (cm)", placeholder: "e.g. 96" },
  { key: "waist", label: "Waist (cm)", placeholder: "e.g. 82" },
  { key: "hip", label: "Hip (cm)", placeholder: "e.g. 98" },
  { key: "shoulder", label: "Shoulder (cm)", placeholder: "e.g. 45" },
  { key: "neck", label: "Neck (cm)", placeholder: "e.g. 39" },
  { key: "sleeveLength", label: "Sleeve Length (cm)", placeholder: "e.g. 62" },
  { key: "armLength", label: "Arm Length (cm)", placeholder: "e.g. 58" },
  { key: "shirtLength", label: "Shirt Length (cm)", placeholder: "e.g. 74" },
  { key: "trouserLength", label: "Trouser Length (cm)", placeholder: "e.g. 102" },
  { key: "inseam", label: "Inseam (cm)", placeholder: "e.g. 78" },
];

export default function MeasurementForm({
  isOpen,
  onClose,
  initialData = null,
  onSuccess,
}) {
  const isEdit = Boolean(initialData);

  const [customers, setCustomers] = useState([]);
  const [customersLoading, setCustomersLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const [formData, setFormData] = useState({
    customerId: "",
    garmentType: "Shirt",
    chest: "",
    waist: "",
    hip: "",
    shoulder: "",
    neck: "",
    sleeveLength: "",
    armLength: "",
    shirtLength: "",
    trouserLength: "",
    inseam: "",
    measurementDate: new Date().toISOString().split("T")[0],
    notes: "",
  });

  // Fetch customers for the dropdown
  useEffect(() => {
    if (isOpen) {
      const loadCustomers = async () => {
        try {
          setCustomersLoading(true);
          const data = await customerService.getCustomers();
          setCustomers(data.customers || []);
        } catch (err) {
          toast.error("Failed to load customer list");
        } finally {
          setCustomersLoading(false);
        }
      };
      loadCustomers();
    }
  }, [isOpen]);

  // Populate form if editing
  useEffect(() => {
    if (initialData) {
      const dateVal = initialData.measurementDate
        ? new Date(initialData.measurementDate).toISOString().split("T")[0]
        : new Date().toISOString().split("T")[0];

      setFormData({
        customerId: initialData.customerId?._id || initialData.customerId || "",
        garmentType: initialData.garmentType || "Shirt",
        chest: initialData.chest ?? "",
        waist: initialData.waist ?? "",
        hip: initialData.hip ?? "",
        shoulder: initialData.shoulder ?? "",
        neck: initialData.neck ?? "",
        sleeveLength: initialData.sleeveLength ?? "",
        armLength: initialData.armLength ?? "",
        shirtLength: initialData.shirtLength ?? "",
        trouserLength: initialData.trouserLength ?? "",
        inseam: initialData.inseam ?? "",
        measurementDate: dateVal,
        notes: initialData.notes || "",
      });
      setErrors({});
    } else {
      setFormData({
        customerId: "",
        garmentType: "Shirt",
        chest: "",
        waist: "",
        hip: "",
        shoulder: "",
        neck: "",
        sleeveLength: "",
        armLength: "",
        shirtLength: "",
        trouserLength: "",
        inseam: "",
        measurementDate: new Date().toISOString().split("T")[0],
        notes: "",
      });
      setErrors({});
    }
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const validate = () => {
    const newErrors = {};

    if (!formData.customerId) {
      newErrors.customerId = "Please select a customer";
    }
    if (!formData.garmentType) {
      newErrors.garmentType = "Garment type is required";
    }

    // Validate measurement numbers (non-negative)
    for (const item of MEASUREMENT_INPUTS) {
      const val = formData[item.key];
      if (val !== "" && val !== null && val !== undefined) {
        const num = Number(val);
        if (isNaN(num)) {
          newErrors[item.key] = "Must be a valid number";
        } else if (num < 0) {
          newErrors[item.key] = "Cannot be negative";
        }
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      setLoading(true);

      const payload = {
        customerId: formData.customerId,
        garmentType: formData.garmentType,
        measurementDate: formData.measurementDate,
        notes: formData.notes.trim(),
      };

      for (const item of MEASUREMENT_INPUTS) {
        const val = formData[item.key];
        payload[item.key] = val !== "" && val !== null ? Number(val) : null;
      }

      if (isEdit) {
        const res = await measurementService.updateMeasurement(
          initialData._id,
          payload
        );
        toast.success(res.message || "Measurement record updated successfully");
        onSuccess(res.measurement);
      } else {
        const res = await measurementService.createMeasurement(payload);
        toast.success(res.message || "Measurement record added successfully");
        onSuccess(res.measurement);
      }

      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-espresso/40 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Modal Dialog */}
      <div className="relative w-full max-w-2xl rounded-2xl border border-line bg-white p-6 shadow-2xl z-10 sm:p-8 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-line pb-4">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-champagne/15 text-espresso">
              <Ruler size={20} className="text-champagne" />
            </div>
            <div>
              <h3 className="font-serif text-xl font-bold text-espresso">
                {isEdit ? "Edit Measurement Record" : "Add Measurements"}
              </h3>
              <p className="text-xs text-muted">
                Record and update bespoke body fitting dimensions in centimeters (cm).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted hover:bg-ivory hover:text-espresso transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          {/* Section 1: Customer & Garment */}
          <div className="rounded-xl border border-line bg-ivory/30 p-4 space-y-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted">
              Patron & Garment Profile
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Select Customer */}
              <div>
                <label className="block text-xs font-semibold text-espresso uppercase tracking-wider mb-1.5">
                  Select Customer *
                </label>
                <select
                  name="customerId"
                  value={formData.customerId}
                  onChange={handleChange}
                  disabled={customersLoading}
                  className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-espresso outline-none transition-all focus:border-champagne ${
                    errors.customerId ? "border-rose-400" : "border-line"
                  }`}
                >
                  <option value="">-- Choose Customer --</option>
                  {customers.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name} ({c.email})
                    </option>
                  ))}
                </select>
                {errors.customerId && (
                  <p className="mt-1 text-xs text-rose-500">{errors.customerId}</p>
                )}
              </div>

              {/* Garment Type */}
              <div>
                <label className="block text-xs font-semibold text-espresso uppercase tracking-wider mb-1.5">
                  Garment Type *
                </label>
                <select
                  name="garmentType"
                  value={formData.garmentType}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-espresso outline-none transition-all focus:border-champagne"
                >
                  {GARMENT_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Section 2: Body Measurements (cm) */}
          <div className="rounded-xl border border-line bg-white p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted">
                Body Measurements (Centimeters)
              </h4>
              <span className="text-[11px] text-muted italic">All fields optional</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {MEASUREMENT_INPUTS.map((item) => (
                <div key={item.key}>
                  <label className="block text-[11px] font-semibold text-espresso uppercase tracking-wider mb-1 truncate">
                    {item.label}
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    name={item.key}
                    placeholder={item.placeholder}
                    value={formData[item.key]}
                    onChange={handleChange}
                    className={`w-full rounded-xl border bg-ivory/30 px-3 py-2 text-sm text-espresso outline-none transition-all placeholder:text-muted/50 focus:bg-white focus:border-champagne ${
                      errors[item.key] ? "border-rose-400" : "border-line"
                    }`}
                  />
                  {errors[item.key] && (
                    <p className="mt-0.5 text-[10px] text-rose-500">{errors[item.key]}</p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Section 3: Date & Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-espresso uppercase tracking-wider mb-1.5">
                Measurement Date
              </label>
              <input
                type="date"
                name="measurementDate"
                value={formData.measurementDate}
                onChange={handleChange}
                className="w-full rounded-xl border border-line bg-ivory/30 px-3.5 py-2.5 text-sm text-espresso outline-none transition-all focus:bg-white focus:border-champagne"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-espresso uppercase tracking-wider mb-1.5">
                Fitting Notes & Alterations
              </label>
              <textarea
                name="notes"
                rows={2}
                placeholder="e.g. Broad shoulders, extra 2cm allowance at waist..."
                value={formData.notes}
                onChange={handleChange}
                className="w-full resize-none rounded-xl border border-line bg-ivory/30 px-3.5 py-2 text-sm text-espresso outline-none transition-all placeholder:text-muted/60 focus:bg-white focus:border-champagne"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-line">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="rounded-xl border border-line px-4 py-2.5 text-sm font-medium text-espresso hover:bg-ivory transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              {loading ? (
                <>
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>Save Measurements</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
