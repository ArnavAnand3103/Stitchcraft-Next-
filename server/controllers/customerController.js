import Customer from "../models/Customer.js";

// GET /api/customers
export const getCustomers = async (req, res, next) => {
  try {
    const search = req.query.search ? String(req.query.search).trim() : "";
    const filter = {};

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } },
      ];
    }

    const customers = await Customer.find(filter).sort({ createdAt: -1 });
    res.json({ customers, count: customers.length });
  } catch (err) {
    next(err);
  }
};

// GET /api/customers/stats
export const getCustomerStats = async (req, res, next) => {
  try {
    const totalCustomers = await Customer.countDocuments();
    const activeCustomers = await Customer.countDocuments({ status: "active" });

    // Count customers registered within the last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const newCustomers = await Customer.countDocuments({ createdAt: { $gte: thirtyDaysAgo } });

    res.json({
      totalCustomers,
      activeCustomers,
      newCustomers,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/customers/:id
export const getCustomerById = async (req, res, next) => {
  try {
    const customer = await Customer.findById(req.params.id);
    if (!customer) {
      return res.status(404).json({ message: "Customer not found" });
    }
    res.json({ customer });
  } catch (err) {
    next(err);
  }
};

// POST /api/customers
export const createCustomer = async (req, res, next) => {
  try {
    const name = String(req.body.name || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const phone = String(req.body.phone || "").trim();
    const address = String(req.body.address || "").trim();
    const status = req.body.status || "active";

    if (!name || name.length < 2) {
      return res.status(400).json({ message: "Full name must be at least 2 characters" });
    }
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ message: "Enter a valid email address" });
    }
    if (!phone) {
      return res.status(400).json({ message: "Phone number is required" });
    }

    const existing = await Customer.findOne({ email });
    if (existing) {
      return res.status(409).json({ message: "A customer with this email already exists" });
    }

    const customer = await Customer.create({ name, email, phone, address, status });
    res.status(201).json({ customer, message: "Customer created successfully" });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: "A customer with this email already exists" });
    }
    next(err);
  }
};

// PUT /api/customers/:id
export const updateCustomer = async (req, res, next) => {
  try {
    const { id } = req.params;
    const customer = await Customer.findById(id);
    if (!customer) {
      return res.status(404).json({ message: "Customer not found" });
    }

    const name = req.body.name !== undefined ? String(req.body.name).trim() : customer.name;
    const email = req.body.email !== undefined ? String(req.body.email).trim().toLowerCase() : customer.email;
    const phone = req.body.phone !== undefined ? String(req.body.phone).trim() : customer.phone;
    const address = req.body.address !== undefined ? String(req.body.address).trim() : customer.address;
    const status = req.body.status || customer.status;

    if (!name || name.length < 2) {
      return res.status(400).json({ message: "Full name must be at least 2 characters" });
    }
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ message: "Enter a valid email address" });
    }
    if (!phone) {
      return res.status(400).json({ message: "Phone number is required" });
    }

    if (email !== customer.email) {
      const emailExists = await Customer.findOne({ email, _id: { $ne: id } });
      if (emailExists) {
        return res.status(409).json({ message: "Another customer already uses this email" });
      }
    }

    customer.name = name;
    customer.email = email;
    customer.phone = phone;
    customer.address = address;
    customer.status = status;

    await customer.save();
    res.json({ customer, message: "Customer updated successfully" });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: "Another customer already uses this email" });
    }
    next(err);
  }
};

// DELETE /api/customers/:id
export const deleteCustomer = async (req, res, next) => {
  try {
    const customer = await Customer.findByIdAndDelete(req.params.id);
    if (!customer) {
      return res.status(404).json({ message: "Customer not found" });
    }
    res.json({ message: "Customer deleted successfully" });
  } catch (err) {
    next(err);
  }
};
