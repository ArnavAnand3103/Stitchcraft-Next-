import api from "./api.js";

export const measurementService = {
  // Fetch measurements with optional search & garmentType filter
  getMeasurements: (params = {}) =>
    api.get("/measurements", { params }).then((r) => r.data),

  // Fetch measurement statistics (Total records, Customers measured, Recent)
  getStats: () =>
    api.get("/measurements/stats").then((r) => r.data),

  // Fetch single measurement record
  getMeasurementById: (id) =>
    api.get(`/measurements/${id}`).then((r) => r.data),

  // Create new measurement record
  createMeasurement: (data) =>
    api.post("/measurements", data).then((r) => r.data),

  // Update existing measurement record
  updateMeasurement: (id, data) =>
    api.put(`/measurements/${id}`, data).then((r) => r.data),

  // Delete measurement record
  deleteMeasurement: (id) =>
    api.delete(`/measurements/${id}`).then((r) => r.data),
};

export default measurementService;
