require("dotenv").config();

const express = require("express");
const cookieParser = require("cookie-parser");
const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoute");
const userRoutes = require("./routes/userRoute");
const { errorHandler, notFound } = require("./middleware/errorMiddleware");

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
app.use(notFound);
app.use(errorHandler);

async function start() {
  await connectDB();
  return app.listen(process.env.PORT || 5000, function() {
    console.log("Auth API listening on port " + (process.env.PORT || 5000));
  });
}
if (require.main === module) {
  start().catch(function(error) {
    console.error("Server startup failed: " + error.message);
    process.exitCode = 1;
  });
}
module.exports = { app, start };
