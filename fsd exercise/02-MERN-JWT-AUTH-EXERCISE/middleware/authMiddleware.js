const { verifyToken } = require("../utils/generateToken");
const User = require("../model/userSchema");

function reject(res, message) {
  return res.status(401).json({ success: false, message: message });
}

async function protect(req, res, next) {
  const token = req.cookies && req.cookies.token;
  if (!token) return reject(res, "Not authorized, please login");
  try {
    const payload = verifyToken(token);
    const user = await User.findById(payload.id).exec();
    if (!user) return reject(res, "User no longer exists");
    req.user = user;
    return next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return reject(res, "Token expired, please login again");
    }
    if (error.name === "JsonWebTokenError" || error.name === "NotBeforeError") {
      return reject(res, "Invalid token");
    }
    return next(error);
  }
}

function authorizeRoles() {
  const roles = Array.from(arguments);
  return function(req, res, next) {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Access denied: " + roles.join(" or ") + " role required"
      });
    }
    return next();
  };
}

function ownProfileOrAdmin(req, res, next) {
  if (req.user.role !== "ADMIN" && String(req.user._id) !== req.params.id) {
    return res.status(403).json({
      success: false,
      message: "Access denied: you can only access your own profile"
    });
  }
  return next();
}

module.exports = { authorizeRoles, ownProfileOrAdmin, protect };
