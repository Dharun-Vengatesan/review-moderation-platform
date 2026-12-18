const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*[^A-Za-z0-9]).{8,}$/;

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 1 },
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
    unique: true,
    match: [emailPattern, "Email must be valid"]
  },
  password: {
    type: String,
    required: true,
    select: false,
    validate: {
      validator: function(value) { return passwordPattern.test(value); },
      message: "Password must be at least 8 characters and include uppercase, lowercase and special characters"
    }
  },
  age: { type: Number, required: true, min: [18, "Age must be 18 or above"] },
  role: { type: String, enum: ["USER", "ADMIN"], default: "USER" }
}, { timestamps: true });

userSchema.pre("save", async function() {
  if (this.isModified("password")) {
    this.password = await bcrypt.hash(this.password, 12);
  }
});

userSchema.methods.comparePassword = function(candidate) {
  return bcrypt.compare(candidate, this.password);
};

module.exports = mongoose.model("User", userSchema);
