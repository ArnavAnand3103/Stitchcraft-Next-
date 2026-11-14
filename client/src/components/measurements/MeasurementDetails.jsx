import { X, Calendar, Shirt, User, FileText, Ruler } from "lucide-react";
import MeasurementCard from "./MeasurementCard.jsx";

export default function MeasurementDetails({ measurement, isOpen, onClose }) {
  if (!isOpen || !measurement) return null;

  const formatDate = (dateString) => {
    if (!dateString) return "—";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const fields = [
    { label: "Chest", value: measurement.chest },
    { label: "Waist", value: measurement.waist },
    { label: "Hip", value: measurement.hip },
    { label: "Shoulder", value: measurement.shoulder },
    { label: "Neck", value: measurement.neck },
    { label: "Sleeve Length", value: measurement.sleeveLength },
    { label: "Arm Length", value: measurement.armLength },
    { label: "Shirt Length", value: measurement.shirtLength },
    { label: "Trouser Length", value: measurement.trouserLength },
    { label: "Inseam", value: measurement.inseam },
  ];

  const customerName = measurement.customerId?.name || "Unknown Customer";
  const customerEmail = measurement.customerId?.email || "";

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
        {/* Header */}
        <div className="flex items-center justify-between border-b border-line pb-4">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-champagne/15 text-espresso">
              <Ruler size={20} className="text-champagne" />
            </div>
            <div>
              <h3 className="font-serif text-xl font-bold text-espresso">
                Fitting Dossier: {measurement.garmentType}
              </h3>
              <p className="text-xs text-muted">
                {customerName} {customerEmail && `• ${customerEmail}`}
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

        {/* Overview Bar */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="flex items-center gap-3 rounded-xl border border-line bg-ivory/30 p-3">
            <User size={18} className="text-champagne shrink-0" />
            <div className="min-w-0">
              <p className="text-[10px] uppercase font-semibold text-muted">Patron</p>
              <p className="text-xs font-semibold text-espresso truncate">{customerName}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-line bg-ivory/30 p-3">
            <Shirt size={18} className="text-champagne shrink-0" />
            <div className="min-w-0">
              <p className="text-[10px] uppercase font-semibold text-muted">Garment Type</p>
              <p className="text-xs font-semibold text-espresso truncate">{measurement.garmentType}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-line bg-ivory/30 p-3">
            <Calendar size={18} className="text-champagne shrink-0" />
            <div className="min-w-0">
              <p className="text-[10px] uppercase font-semibold text-muted">Measured Date</p>
              <p className="text-xs font-semibold text-espresso truncate">{formatDate(measurement.measurementDate)}</p>
            </div>
          </div>
        </div>

        {/* Measurement Grid */}
        <div className="mt-6">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-muted mb-3">
            Tailoring Metrics (Centimeters)
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {fields.map((f) => (
              <MeasurementCard key={f.label} label={f.label} value={f.value} />
            ))}
          </div>
        </div>

        {/* Notes */}
        <div className="mt-6 rounded-xl border border-line bg-[#FAF8F5] p-4">
          <div className="flex items-center gap-2 mb-1.5">
            <FileText size={15} className="text-champagne" />
            <h5 className="text-xs font-semibold uppercase tracking-wider text-espresso">
              Fitting Notes & Observations
            </h5>
          </div>
          <p className="text-xs text-muted whitespace-pre-wrap">
            {measurement.notes || "No fitting notes recorded for this pattern."}
          </p>
        </div>

        {/* Footer */}
        <div className="mt-6 flex justify-end border-t border-line pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-espresso px-5 py-2.5 text-sm font-medium text-white hover:bg-espresso/90 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
