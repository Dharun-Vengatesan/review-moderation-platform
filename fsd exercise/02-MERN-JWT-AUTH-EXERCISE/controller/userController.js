const users = require("../service/userServices");
const { safeUser } = require("./authController");

async function list(req, res, next) {
  try {
    const result = await users.list();
    return res.json({
      success: true,
      message: "Users fetched successfully",
      count: result.length,
      data: result.map(safeUser)
    });
  } catch (error) { return next(error); }
}
async function get(req, res, next) {
  try {
    return res.json({ success: true, message: "User fetched successfully", data: safeUser(await users.get(req.params.id)) });
  } catch (error) { return next(error); }
}
async function update(req, res, next) {
  try {
    const user = await users.update(req.params.id, req.body || {}, req.user);
    return res.json({ success: true, message: "User updated successfully", data: safeUser(user) });
  } catch (error) { return next(error); }
}
async function remove(req, res, next) {
  try {
    await users.remove(req.params.id);
    return res.json({ success: true, message: "User deleted successfully" });
  } catch (error) { return next(error); }
}

module.exports = { get, list, remove, update };
