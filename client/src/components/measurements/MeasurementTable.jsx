import { Eye, Pencil, Trash2, Ruler } from "lucide-react";

export default function MeasurementTable({
  measurements = [],
  loading = false,
  onView,
  onEdit,
  onDelete,
}) {
  const formatDate = (dateString) => {
    if (!dateString) return "—";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const formatVal = (val) => {
    if (val === null || val === undefined || val === "") return "—";
    return `${val} cm`;
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center rounded-2xl border border-line bg-white shadow-soft">
        <div className="flex items-center gap-3 text-muted">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-champagne border-t-transparent" />
          <span className="text-sm">Loading body measurements...</span>
        </div>
      </div>
    );
  }

  if (measurements.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-line bg-white py-16 text-center shadow-soft">
        <div className="grid h-14 w-14 place-items-center rounded-full bg-ivory text-muted">
          <Ruler size={24} className="text-champagne" />
        </div>
        <h3 className="mt-4 font-serif text-lg font-bold text-espresso">
          No Measurement Records Found
        </h3>
        <p className="mt-1 text-sm text-muted max-w-sm">
          No body measurement profiles match your filter, or no fittings have been recorded yet.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-soft">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-espresso">
          <thead className="border-b border-line bg-[#FAF8F5] text-xs font-semibold text-muted uppercase tracking-wider">
            <tr>
              <th scope="col" className="px-6 py-4">Customer Name</th>
              <th scope="col" className="px-6 py-4">Garment Type</th>
              <th scope="col" className="px-6 py-4">Chest</th>
              <th scope="col" className="px-6 py-4">Waist</th>
              <th scope="col" className="px-6 py-4">Shoulder</th>
              <th scope="col" className="px-6 py-4">Measurement Date</th>
              <th scope="col" className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line/60">
            {measurements.map((m) => {
              const customerName = m.customerId?.name || "Unknown Customer";
              const customerEmail = m.customerId?.email || "";

              return (
                <tr key={m._id} className="transition-colors hover:bg-ivory/50">
                  <td className="whitespace-nowrap px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="grid h-8 w-8 place-items-center rounded-full bg-champagne/15 text-xs font-bold text-espresso">
                        {customerName ? customerName.charAt(0).toUpperCase() : "C"}
                      </div>
                      <div>
                        <span className="font-medium text-espresso">{customerName}</span>
                        {customerEmail && (
                          <p className="text-[11px] text-muted">{customerEmail}</p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-6 py-4">
                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                      {m.garmentType}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-muted font-medium">
                    {formatVal(m.chest)}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-muted font-medium">
                    {formatVal(m.waist)}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-muted font-medium">
                    {formatVal(m.shoulder)}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-muted">
                    {formatDate(m.measurementDate)}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onView(m)}
                        title="View Measurements"
                        className="rounded-lg p-1.5 text-muted hover:bg-ivory hover:text-espresso transition-colors"
                      >
                        <Eye size={17} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEdit(m)}
                        title="Edit Measurements"
                        className="rounded-lg p-1.5 text-muted hover:bg-blue-50 hover:text-blue-600 transition-colors"
                      >
                        <Pencil size={17} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(m)}
                        title="Delete Record"
                        className="rounded-lg p-1.5 text-muted hover:bg-rose-50 hover:text-rose-600 transition-colors"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
