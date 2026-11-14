import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import bcrypt from "bcrypt";
import { connectDB } from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import customerRoutes from "./routes/customerRoutes.js";
import measurementRoutes from "./routes/measurementRoutes.js";
import fabricRoutes, { selectionRouter as fabricSelectionRoutes } from "./routes/fabricRoutes.js";
import User from "./models/User.js";
import Customer from "./models/Customer.js";
import Fabric from "./models/Fabric.js";

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());

app.get("/api/health", (req, res) => res.json({ status: "ok" }));
app.use("/api/auth", authRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/measurements", measurementRoutes);
app.use("/api/fabrics", fabricRoutes);
app.use("/api/fabric-selections", fabricSelectionRoutes);

app.use((req, res) => res.status(404).json({ message: "Route not found" }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({
    message: process.env.NODE_ENV === "production" && !err.status ? "Something went wrong" : err.message,
  });
});

const PORT = process.env.PORT || 5000;

// Ensure at least one admin account exists for testing and development
const seedDefaultAdmin = async () => {
  try {
    const adminExists = await User.findOne({ role: "admin" });
    if (!adminExists) {
      const hashedPassword = await bcrypt.hash("Admin@123", 12);
      await User.create({
        name: "Atelier Administrator",
        email: "admin@stitchcraft.com",
        phone: "+1 (555) 019-2834",
        password: hashedPassword,
        role: "admin",
        approvalStatus: "approved",
      });
      console.log("[Seed] Created default admin account: admin@stitchcraft.com / Admin@123");
    }
  } catch (err) {
    console.error("[Seed] Error verifying default admin:", err.message);
  }
};

// Sync registered customers from User collection into Customer collection
const syncExistingCustomers = async () => {
  try {
    const customerUsers = await User.find({ role: "customer" });
    for (const u of customerUsers) {
      await Customer.findOneAndUpdate(
        { email: u.email },
        {
          $setOnInsert: {
            name: u.name,
            email: u.email,
            phone: u.phone,
            status: u.approvalStatus === "approved" ? "active" : "inactive",
            createdAt: u.createdAt,
          },
        },
        { upsert: true, new: true }
      );
    }
    console.log(`[Sync] Synced ${customerUsers.length} registered customer user(s) into Customer directory`);
  } catch (err) {
    console.error("[Sync] Error syncing customer users:", err.message);
  }
};

// Seed a starter collection of premium tailoring fabrics if empty
const seedInitialFabrics = async () => {
  try {
    const count = await Fabric.countDocuments();
    if (count === 0) {
      const initialFabrics = [
        {
          name: "Egyptian Giza Cotton",
          category: "Cotton",
          color: "Pure White",
          description: "Ultra-breathable 100% long-staple cotton perfect for formal bespoke shirts and crisp collars.",
          pricePerMeter: 24.5,
          availableQuantity: 120,
          imageUrl: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=800&auto=format&fit=crop&q=80",
        },
        {
          name: "Raw Mulberry Silk",
          category: "Silk",
          color: "Royal Blue",
          description: "Lustrous pure mulberry silk with subtle slub texture, ideal for evening jackets and ethnic kurtas.",
          pricePerMeter: 68.0,
          availableQuantity: 45,
          imageUrl: "https://images.unsplash.com/photo-1607083206869-4c7672e72a8a?w=800&auto=format&fit=crop&q=80",
        },
        {
          name: "Belgian Heritage Linen",
          category: "Linen",
          color: "Sage Green",
          description: "Crisp medium-weight pure flax linen for relaxed summer trousers, blazers, and safari shirts.",
          pricePerMeter: 38.0,
          availableQuantity: 85,
          imageUrl: "https://images.unsplash.com/photo-1598032895397-b9472444bf93?w=800&auto=format&fit=crop&q=80",
        },
        {
          name: "Japanese Kurabo Denim",
          category: "Denim",
          color: "Deep Indigo",
          description: "13.5oz raw ring-spun cotton denim with authentic selvedge edge for custom tailored jeans.",
          pricePerMeter: 32.0,
          availableQuantity: 60,
          imageUrl: "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=800&auto=format&fit=crop&q=80",
        },
        {
          name: "Tropical Poly-Wool Twill",
          category: "Polyester",
          color: "Charcoal Grey",
          description: "Wrinkle-resistant durable performance weave with high drape for bespoke business suits.",
          pricePerMeter: 29.0,
          availableQuantity: 110,
          imageUrl: "https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?w=800&auto=format&fit=crop&q=80",
        },
        {
          name: "Italian Cashmere Flannel",
          category: "Other",
          color: "Warm Camel",
          description: "Luxuriously soft brushed cashmere blend for bespoke winter overcoats and tailored waistcoats.",
          pricePerMeter: 89.0,
          availableQuantity: 30,
          imageUrl: "https://images.unsplash.com/photo-1520006403909-838d6b92c22e?w=800&auto=format&fit=crop&q=80",
        },
      ];
      await Fabric.insertMany(initialFabrics);
      console.log(`[Seed] Seeded ${initialFabrics.length} starter fabrics into catalog`);
    }
  } catch (err) {
    console.error("[Seed] Error seeding starter fabrics:", err.message);
  }
};

connectDB()
  .then(async () => {
    await seedDefaultAdmin();
    await syncExistingCustomers();
    await seedInitialFabrics();
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch((err) => {
    console.error("Database connection failed:", err.message);
    process.exit(1);
  });
