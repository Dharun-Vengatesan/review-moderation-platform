const users = require("../service/userServices");
const { publicUser } = require("./authController");

async function list(req, res, next) {
  try {
    const items = await users.list();
    return res.json({ success: true, message: "Users fetched successfully", count: items.length, data: items.map(publicUser) });
  } catch (error) { return next(error); }
}
async function get(req, res, next) {
  try {
    return res.json({ success: true, message: "User fetched successfully", data: publicUser(await users.get(req.params.id)) });
  } catch (error) { return next(error); }
}
async function getRequests(req, res, next) {
  try {
    const items = await users.requestsFor(req.params.id);
    return res.json({ success: true, message: "Requests fetched successfully", count: items.length, data: items });
  } catch (error) { return next(error); }
}
async function remove(req, res, next) {
  try {
    const deletedRequests = await users.remove(req.params.id);
    return res.json({
      success: true,
      message: "User and their requests deleted successfully",
      deletedRequests: deletedRequests
    });
  } catch (error) { return next(error); }
}

module.exports = { get, getRequests, list, remove };
