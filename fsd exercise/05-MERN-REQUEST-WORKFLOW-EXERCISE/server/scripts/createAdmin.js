require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("../config/db");
const User = require("../model/userSchema");

async function seedAdmin() {
  const required = ["ADMIN_NAME", "ADMIN_EMAIL", "ADMIN_PASSWORD", "ADMIN_AGE"];
  const missing = required.filter(function(key) { return !process.env[key]; });
  if (missing.length) throw new Error("Missing environment variables: " + missing.join(", "));
  await connectDB();
  const email = process.env.ADMIN_EMAIL.trim().toLowerCase();
  if (await User.exists({ email })) {
    console.log("Admin already exists; no changes made.");
    return;
  }
  await new User({
    name: process.env.ADMIN_NAME,
    email,
    password: process.env.ADMIN_PASSWORD,
    age: Number(process.env.ADMIN_AGE),
    role: "ADMIN"
  }).save();
  console.log("Admin account created.");
}

if (require.main === module) {
  seedAdmin().catch(function(error) {
    console.error("Could not create admin: " + error.message);
    process.exitCode = 1;
  }).finally(function() { return mongoose.disconnect(); });
}
module.exports = seedAdmin;
