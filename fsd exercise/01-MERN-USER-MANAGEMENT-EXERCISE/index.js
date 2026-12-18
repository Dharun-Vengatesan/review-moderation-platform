require("dotenv").config();

const express = require("express");
const connectDB = require("./config/db");
const userRoutes = require("./routes/userRoute");
const { errorHandler, notFound } = require("./middleware/errorMiddleware");

const app = express();
app.use(express.json({ limit: "10kb" }));
app.get("/health", function(req, res) {
  return res.json({ status: "OK", message: "Server is running" });
});
app.use("/api/users", userRoutes);
app.use(notFound);
app.use(errorHandler);

async function start() {
  await connectDB();
  const port = process.env.PORT || 5000;
  return app.listen(port, function() {
    console.log("User API listening on port " + port);
  });
}

if (require.main === module) {
  start().catch(function(error) {
    console.error("Server startup failed: " + error.message);
    process.exitCode = 1;
  });
}

module.exports = { app, start };
