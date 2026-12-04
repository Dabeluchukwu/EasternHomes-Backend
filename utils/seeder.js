import "dotenv/config"; // MUST BE THE FIRST LINE
import mongoose from "mongoose";
import Admin from "../models/Admin.js";
import connectDB from "../config/db.js";

const seedAdmin = async () => {
  try {
    await connectDB();

    const adminEmail = "admin@easternhomes.com"; // Change if you want
    const adminPassword = "Admin123!"; // Change this to a secure password

    const existingAdmin = await Admin.findOne({ email: adminEmail });

    if (existingAdmin) {
      console.log("Admin already exists. Skipping seeder.");
      process.exit(0);
    }

    const admin = new Admin({
      name: "Super Admin",
      email: adminEmail,
      password: adminPassword,
    });

    await admin.save();
    console.log("✅ Admin seeded successfully!");
    console.log(`Email: ${adminEmail}`);
    console.log(`Password: ${adminPassword}`);
    process.exit(0);
  } catch (error) {
    console.error(`❌ Error: ${error.message}`);
    process.exit(1);
  }
};

seedAdmin();