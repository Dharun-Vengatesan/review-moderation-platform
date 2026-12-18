const requests = require("../service/requestServices");

function listed(res, items) {
  return res.json({
    success: true,
    message: "Requests fetched successfully",
    count: items.length,
    data: items
  });
}
async function create(req, res, next) {
  try {
    const item = await requests.create(req.user._id, req.body || {});
    return res.status(201).json({ success: true, message: "Draft created successfully", data: item });
  } catch (error) { return next(error); }
}
async function mine(req, res, next) {
  try { return listed(res, await requests.listMine(req.user._id)); }
  catch (error) { return next(error); }
}
async function list(req, res, next) {
  try { return listed(res, await requests.listAll()); }
  catch (error) { return next(error); }
}
async function get(req, res, next) {
  try {
    return res.json({ success: true, message: "Request fetched successfully", data: await requests.get(req.params.id, req.user) });
  } catch (error) { return next(error); }
}
async function update(req, res, next) {
  try {
    const item = await requests.updateDraft(req.params.id, req.user, req.body || {});
    return res.json({ success: true, message: "Draft updated successfully", data: item });
  } catch (error) { return next(error); }
}
async function ownerTransition(action, successMessage, req, res, next) {
  try {
    const item = await requests.transitionOwner(req.params.id, req.user, action);
    return res.json({ success: true, message: successMessage, data: item });
  } catch (error) { return next(error); }
}
function submit(req, res, next) {
  return ownerTransition("submit", "Request submitted successfully", req, res, next);
}
function discard(req, res, next) {
  return ownerTransition("discard", "Draft discarded successfully", req, res, next);
}
function cancel(req, res, next) {
  return ownerTransition("cancel", "Request cancelled successfully", req, res, next);
}
async function decide(req, res, next) {
  try {
    const item = await requests.decide(req.params.id, req.user, req.body || {});
    const message = item.status === "APPROVED" ? "Request approved successfully" : "Request rejected successfully";
    return res.json({ success: true, message: message, data: item });
  } catch (error) { return next(error); }
}

module.exports = { cancel, create, decide, discard, get, list, mine, submit, update };
