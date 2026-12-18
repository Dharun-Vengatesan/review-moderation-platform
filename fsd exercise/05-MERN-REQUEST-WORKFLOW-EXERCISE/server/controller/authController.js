const auth = require("../service/authServices");
const generateToken = require("../utils/generateToken");

function safeUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    age: user.age,
    role: user.role
  };
}
const cookieSettings = {
  httpOnly: true,
  sameSite: "strict",
  secure: process.env.NODE_ENV === "production",
  maxAge: 86400000,
  path: "/"
};
async function register(req, res, next) {
  try {
    const user = await auth.register(req.body || {});
    return res.status(201).json({ success: true, message: "User registered successfully", data: safeUser(user) });
  } catch (error) { return next(error); }
}
async function login(req, res, next) {
  try {
    const body = req.body || {};
    if (!body.email || !body.password) {
      return res.status(400).json({ success: false, message: "Email and password are required" });
    }
    const user = await auth.login(body.email, body.password);
    res.cookie("token", generateToken(user._id), cookieSettings);
    return res.json({ success: true, message: "Login successful", data: safeUser(user) });
  } catch (error) { return next(error); }
}
function logout(req, res) {
  res.clearCookie("token", {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/"
  });
  return res.json({ success: true, message: "Logged out successfully" });
}
function me(req, res) {
  return res.json({ success: true, message: "User fetched successfully", data: safeUser(req.user) });
}

module.exports = { login, logout, me, register, safeUser };
