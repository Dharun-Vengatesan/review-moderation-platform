const mongoose = require("mongoose");
const Request = require("../model/requestSchema");

const editable = ["loanType", "amount", "tenureMonths", "purpose"];
function fail(status, message, errors) {
  const error = new Error(message);
  error.status = status;
  if (errors) error.errors = errors;
  return error;
}
function validId(id) {
  if (!mongoose.isValidObjectId(id)) throw fail(400, "Invalid request id");
}
function requestQuery() {
  return Request.find();
}

async function create(userId, input) {
  const request = new Request({
    user: userId,
    loanType: input.loanType,
    amount: input.amount,
    tenureMonths: input.tenureMonths,
    purpose: input.purpose
  });
  return request.save();
}
async function listMine(userId) {
  return requestQuery().where({ user: userId }).sort({ createdAt: -1 }).exec();
}
async function listAll() {
  return requestQuery().populate("user", "name email role").sort({ createdAt: -1 }).exec();
}
async function findOne(id, actor) {
  validId(id);
  const request = await Request.findById(id)
    .populate("user", "name email role")
    .populate("reviewedBy", "name email")
    .exec();
  if (!request) throw fail(404, "Request not found");
  if (actor.role !== "ADMIN" && String(request.user._id) !== String(actor._id)) {
    throw fail(403, "Access denied: you can only access your own requests");
  }
  return request;
}
async function editableByOwner(id, actor, action) {
  validId(id);
  const request = await Request.findById(id).exec();
  if (!request) throw fail(404, "Request not found");
  if (String(request.user) !== String(actor._id)) {
    throw fail(403, "Access denied: only the owner can edit or cancel this request");
  }
  if (request.status !== "PENDING") {
    throw fail(409, "Request is already " + request.status + " and cannot be changed");
  }
  if (action) {
    const keys = Object.keys(action);
    if (!keys.length) throw fail(400, "No fields provided to update");
    if (keys.some(function(key) { return !editable.includes(key); })) {
      throw fail(400, "Only loanType, amount, tenureMonths and purpose can be edited");
    }
    keys.forEach(function(key) { request[key] = action[key]; });
    await request.save();
  }
  return request;
}
async function update(id, actor, input) {
  return editableByOwner(id, actor, input);
}
async function cancel(id, actor) {
  const request = await editableByOwner(id, actor);
  request.status = "CANCELLED";
  await request.save();
  return request;
}
async function decide(id, admin, input) {
  validId(id);
  const request = await Request.findById(id).exec();
  if (!request) throw fail(404, "Request not found");
  if (request.status !== "PENDING") {
    throw fail(409, "Request is already " + request.status + " and cannot be changed");
  }
  if (!["APPROVED", "REJECTED"].includes(input.status)) {
    throw fail(400, "Status must be APPROVED or REJECTED");
  }
  const remarks = typeof input.remarks === "string" ? input.remarks.trim() : "";
  if (input.status === "REJECTED" && !remarks) {
    throw fail(400, "Remarks are required when rejecting a request");
  }
  if (remarks.length > 300) {
    throw fail(400, "Validation failed", ["Remarks must be 300 characters or fewer"]);
  }
  request.status = input.status;
  request.reviewedBy = admin._id;
  request.reviewedAt = new Date();
  request.remarks = remarks;
  await request.save();
  return request;
}

module.exports = { cancel, create, decide, findOne, listAll, listMine, update };
