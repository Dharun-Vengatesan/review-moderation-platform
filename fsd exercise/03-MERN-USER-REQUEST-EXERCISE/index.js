require("dotenv").config();

const express = require("express");
const cookieParser = require("cookie-parser");
const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoute");
const userRoutes = require("./routes/userRoute");
const requestRoutes = require("./routes/requestRoute");
const { errors, routeMissing } = require("./middleware/errorMiddleware");

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error("JWT_SECRET must contain at least 32 characters");
}

const app = express();
app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());
app.get("/health", function(req, res) {
  return res.json({ status: "OK", message: "Server is running" });
});
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/requests", requestRoutes);
app.use(routeMissing);
app.use(errors);

async function start() {
  await connectDB();
  const port = process.env.PORT || 5000;
  return app.listen(port, function() { console.log("Bank request API listening on " + port); });
}
if (require.main === module) {
  start().catch(function(error) {
    console.error("Server startup failed: " + error.message);
    process.exitCode = 1;
  });
}
module.exports = { app, start };
