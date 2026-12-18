const User = require("../model/userSchema");

async function register(input) {
  return new User({
    name: input.name,
    email: input.email,
    password: input.password,
    age: input.age,
    role: "USER"
  }).save();
}

async function login(email, password) {
  const user = await User.findOne({ email: String(email || "").trim().toLowerCase() })
    .select("+password").exec();
  if (!user) {
    const error = new Error("User not found with this email");
    error.status = 404;
    throw error;
  }
  if (!await user.comparePassword(password)) {
    const error = new Error("Incorrect password");
    error.status = 401;
    throw error;
  }
  return user;
}

module.exports = { login, register };
