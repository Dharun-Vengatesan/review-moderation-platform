const mongoose = require("mongoose");
const User = require("../model/userSchema");
const Request = require("../model/requestSchema");

function checkId(id) {
  if (!mongoose.isValidObjectId(id)) {
    const error = new Error("Invalid user id");
    error.status = 400;
    throw error;
  }
}
async function list() {
  return User.find().select("-password").exec();
}
async function get(id) {
  checkId(id);
  const user = await User.findById(id).select("-password").exec();
  if (!user) {
    const error = new Error("User not found");
    error.status = 404;
    throw error;
  }
  return user;
}
async function requestsFor(id) {
  const user = await get(id);
  return Request.find({ user: user._id }).sort({ createdAt: -1 }).exec();
}
async function remove(id) {
  const user = await get(id);
  if (user.role === "ADMIN") {
    const error = new Error("ADMIN account cannot be deleted");
    error.status = 403;
    throw error;
  }
  const deletedRequests = await Request.deleteMany({ user: user._id }).exec();
  await User.deleteOne({ _id: user._id }).exec();
  return deletedRequests.deletedCount;
}

module.exports = { get, list, remove, requestsFor };
