const requests = require("../service/requestServices");

function respondList(res, items) {
  return res.json({ success: true, message: "Requests fetched successfully", count: items.length, data: items });
}
async function create(req, res, next) {
  try {
    const item = await requests.create(req.user._id, req.body || {});
    return res.status(201).json({ success: true, message: "Request created successfully", data: item });
  } catch (error) { return next(error); }
}
async function mine(req, res, next) {
  try { return respondList(res, await requests.listMine(req.user._id)); }
  catch (error) { return next(error); }
}
async function list(req, res, next) {
  try { return respondList(res, await requests.listAll()); }
  catch (error) { return next(error); }
}
async function get(req, res, next) {
  try {
    const item = await requests.findOne(req.params.id, req.user);
    return res.json({ success: true, message: "Request fetched successfully", data: item });
  } catch (error) { return next(error); }
}
async function update(req, res, next) {
  try {
    const item = await requests.update(req.params.id, req.user, req.body || {});
    return res.json({ success: true, message: "Request updated successfully", data: item });
  } catch (error) { return next(error); }
}
async function cancel(req, res, next) {
  try {
    const item = await requests.cancel(req.params.id, req.user);
    return res.json({ success: true, message: "Request cancelled successfully", data: item });
  } catch (error) { return next(error); }
}
async function decide(req, res, next) {
  try {
    const item = await requests.decide(req.params.id, req.user, req.body || {});
    const message = item.status === "APPROVED" ? "Request approved successfully" : "Request rejected successfully";
    return res.json({ success: true, message: message, data: item });
  } catch (error) { return next(error); }
}

module.exports = { cancel, create, decide, get, list, mine, update };
