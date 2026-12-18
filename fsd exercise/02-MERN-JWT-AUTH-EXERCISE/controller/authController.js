const authService = require("../service/authServices");
const { createToken } = require("../utils/generateToken");

const cookieOptions = {
  httpOnly: true,
  sameSite: "strict",
  secure: process.env.NODE_ENV === "production",
  maxAge: 24 * 60 * 60 * 1000,
  path: "/"
};
function safeUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    age: user.age,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  };
}
function missingCredentials(body, keys) {
  return keys.some(function(key) {
    return body[key] === undefined || body[key] === null || body[key] === "";
  });
}

async function register(req, res, next) {
  try {
    const user = await authService.register(req.body || {});
    return res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: safeUser(user)
    });
  } catch (error) {
    return next(error);
  }
}
async function login(req, res, next) {
  try {
    if (missingCredentials(req.body || {}, ["email", "password"])) {
      return res.status(400).json({ success: false, message: "Email and password are required" });
    }
    const user = await authService.login(req.body.email, req.body.password);
    res.cookie("token", createToken(user._id), cookieOptions);
    return res.json({ success: true, message: "Login successful", data: safeUser(user) });
  } catch (error) {
    return next(error);
  }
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
  return res.json({ success: true, data: safeUser(req.user) });
}

module.exports = { login, logout, me, register, safeUser };
