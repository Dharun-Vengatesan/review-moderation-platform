function routeMissing(req, res) {
  return res.status(404).json({ success: false, message: "Route not found" });
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  let status = error.status || 500;
  let message = error.message || "Internal server error";
  const body = { success: false, message: message };
  if (error.code === 11000) {
    status = 409;
    body.message = "Email already exists";
  } else if (error.name === "ValidationError") {
    status = 400;
    body.message = "Validation failed";
    body.errors = Object.values(error.errors).map(function(item) { return item.message; });
  } else if (error.name === "CastError") {
    status = 400;
    body.message = "Invalid request id";
  } else if (error.errors) {
    body.errors = error.errors;
  } else if (error.name === "TokenExpiredError") {
    status = 401;
    body.message = "Token expired, please login again";
  } else if (error.name === "JsonWebTokenError") {
    status = 401;
    body.message = "Invalid token";
  } else if (status === 500) {
    console.error(error);
    body.message = "Internal server error";
  }
  return res.status(status).json(body);
}

module.exports = { errorHandler, routeMissing };
