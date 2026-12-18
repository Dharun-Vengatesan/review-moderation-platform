const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*[^A-Za-z0-9]).{8,}$/;

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, "Name is required"],
    trim: true,
    minlength: [1, "Name is required"]
  },
  email: {
    type: String,
    required: [true, "Email is required"],
    trim: true,
    lowercase: true,
    unique: true,
    match: [emailPattern, "Email must be valid"]
  },
  password: {
    type: String,
    required: [true, "Password is required"],
    validate: {
      validator: function(value) {
        return passwordPattern.test(value);
      },
      message: "Password must be at least 8 characters and include uppercase, lowercase and special characters"
    },
    select: false
  },
  age: {
    type: Number,
    required: [true, "Age is required"],
    min: [18, "Age must be 18 or above"]
  },
  role: {
    type: String,
    enum: ["USER", "ADMIN"],
    default: "USER"
  }
}, { timestamps: true });

userSchema.pre("save", async function() {
  if (this.isModified("password")) {
    this.password = await bcrypt.hash(this.password, 12);
  }
});

module.exports = mongoose.model("User", userSchema);
