const mongoose = require("mongoose");
const User = require("../model/userSchema");

const editableFields = ["name", "email", "password", "age", "role"];

function isValidId(id) {
  return mongoose.isValidObjectId(id);
}

async function createUser(input) {
  return new User({
    name: input.name,
    email: input.email,
    password: input.password,
    age: input.age,
    role: input.role
  }).save();
}

async function listUsers() {
  return User.find().select("-password").exec();
}

async function findUser(id) {
  if (!isValidId(id)) {
    const error = new Error("Invalid user id");
    error.status = 400;
    throw error;
  }
  const user = await User.findById(id).select("-password").exec();
  if (!user) {
    const error = new Error("User not found");
    error.status = 404;
    throw error;
  }
  return user;
}

async function updateUser(id, input) {
  if (!isValidId(id)) {
    const error = new Error("Invalid user id");
    error.status = 400;
    throw error;
  }
  const fields = Object.keys(input || {});
  if (!fields.length) {
    const error = new Error("Validation failed");
    error.status = 400;
    error.errors = ["No fields provided to update"];
    throw error;
  }
  if (fields.some(function(field) { return !editableFields.includes(field); })) {
    const error = new Error("Validation failed");
    error.status = 400;
    error.errors = ["Only name, email, password, age and role can be updated"];
    throw error;
  }
  const user = await User.findById(id).exec();
  if (!user) {
    const error = new Error("User not found");
    error.status = 404;
    throw error;
  }
  fields.forEach(function(field) {
    user[field] = input[field];
  });
  await user.save();
  return User.findById(id).select("-password").exec();
}

async function deleteUser(id) {
  if (!isValidId(id)) {
    const error = new Error("Invalid user id");
    error.status = 400;
    throw error;
  }
  const user = await User.findByIdAndDelete(id).exec();
  if (!user) {
    const error = new Error("User not found");
    error.status = 404;
    throw error;
  }
}

module.exports = { createUser, deleteUser, findUser, isValidId, listUsers, updateUser };
