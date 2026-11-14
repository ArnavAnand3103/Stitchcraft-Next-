import api from "./api.js";

export const customerService = {
  // Fetch all customers with optional search term
  getCustomers: (search = "") =>
    api.get(`/customers${search ? `?search=${encodeURIComponent(search)}` : ""}`).then((r) => r.data),

  // Fetch customer statistics (Total, Active, New)
  getStats: () =>
    api.get("/customers/stats").then((r) => r.data),

  // Fetch single customer by ID
  getCustomerById: (id) =>
    api.get(`/customers/${id}`).then((r) => r.data),

  // Create a new customer
  createCustomer: (data) =>
    api.post("/customers", data).then((r) => r.data),

  // Update existing customer
  updateCustomer: (id, data) =>
    api.put(`/customers/${id}`, data).then((r) => r.data),

  // Delete customer by ID
  deleteCustomer: (id) =>
    api.delete(`/customers/${id}`).then((r) => r.data),
};

export default customerService;
