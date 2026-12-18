const users = require("../service/userServices");

function dataFor(user) {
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

async function create(req, res, next) {
  try {
    const user = await users.createUser(req.body || {});
    return res.status(201).json({
      success: true,
      message: "User created successfully",
      data: dataFor(user)
    });
  } catch (error) {
    return next(error);
  }
}

async function list(req, res, next) {
  try {
    const result = await users.listUsers();
    return res.json({ success: true, count: result.length, data: result.map(dataFor) });
  } catch (error) {
    return next(error);
  }
}

async function get(req, res, next) {
  try {
    const user = await users.findUser(req.params.id);
    return res.json({ success: true, data: dataFor(user) });
  } catch (error) {
    return next(error);
  }
}

async function update(req, res, next) {
  try {
    const user = await users.updateUser(req.params.id, req.body || {});
    return res.json({ success: true, message: "User updated successfully", data: dataFor(user) });
  } catch (error) {
    return next(error);
  }
}

async function remove(req, res, next) {
  try {
    await users.deleteUser(req.params.id);
    return res.json({ success: true, message: "User deleted successfully" });
  } catch (error) {
    return next(error);
  }
}

module.exports = { create, get, list, remove, update };
