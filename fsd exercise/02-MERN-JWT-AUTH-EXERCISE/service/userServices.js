const mongoose = require("mongoose");
const User = require("../model/userSchema");

const editable = ["name", "email", "password", "age", "role"];
function fail(status, message, errors) {
  const error = new Error(message);
  error.status = status;
  if (errors) error.errors = errors;
  return error;
}
function checkId(id) {
  if (!mongoose.isValidObjectId(id)) throw fail(400, "Invalid user id");
}

async function list() {
  return User.find().select("-password").exec();
}
async function get(id) {
  checkId(id);
  const user = await User.findById(id).select("-password").exec();
  if (!user) throw fail(404, "User not found");
  return user;
}
async function update(id, input, actor) {
  checkId(id);
  const fields = Object.keys(input || {});
  if (!fields.length) throw fail(400, "No fields provided to update");
  if (fields.some(function(field) { return !editable.includes(field); })) {
    throw fail(400, "Only name, email, password and age can be updated");
  }
  if (fields.includes("role") && actor.role !== "ADMIN") {
    throw fail(403, "Only ADMIN can change a role");
  }
  const user = await User.findById(id).exec();
  if (!user) throw fail(404, "User not found");
  fields.forEach(function(field) { user[field] = input[field]; });
  await user.save();
  return User.findById(id).select("-password").exec();
}
async function remove(id) {
  checkId(id);
  const user = await User.findByIdAndDelete(id).exec();
  if (!user) throw fail(404, "User not found");
}

module.exports = { get, list, remove, update };
