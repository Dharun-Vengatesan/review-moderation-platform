const mongoose = require("mongoose");
const Request = require("../model/requestSchema");

const editableFields = ["loanType", "amount", "tenureMonths", "purpose"];
const queryVisible = { isDeleted: false };

function fail(status, message, errors) {
  const error = new Error(message);
  error.status = status;
  if (errors) error.errors = errors;
  return error;
}
function validateId(id) {
  if (!mongoose.isValidObjectId(id)) throw fail(400, "Invalid request id");
}
function assertOwner(request, user) {
  if (String(request.user) !== String(user._id)) {
    throw fail(403, "Access denied: only the owner can edit, submit, cancel, or discard this request");
  }
}
function expectedState(request, state, message) {
  if (request.status !== state) throw fail(409, message);
}
async function visibleRequest(id, actor) {
  validateId(id);
  const request = await Request.findOne({ _id: id, ...queryVisible }).exec();
  if (!request) throw fail(404, "Request not found");
  if (actor.role === "ADMIN" && request.status === "DRAFT") {
    throw fail(404, "Request not found");
  }
  if (actor.role === "USER" && String(request.user) !== String(actor._id)) {
    throw fail(403, "Access denied: you can only access your own requests");
  }
  return request;
}
async function listMine(userId) {
  return Request.find({ ...queryVisible, user: userId }).sort({ createdAt: -1 }).exec();
}
async function listAll() {
  return Request.find({ ...queryVisible, status: { $ne: "DRAFT" } })
    .populate("user", "name email role")
    .sort({ createdAt: -1 })
    .exec();
}
async function create(userId, input) {
  return new Request({
    user: userId,
    loanType: input.loanType,
    amount: input.amount,
    tenureMonths: input.tenureMonths,
    purpose: input.purpose
  }).save();
}
async function get(id, actor) {
  const request = await visibleRequest(id, actor);
  await request.populate([
    { path: "user", select: "name email role" },
    { path: "reviewedBy", select: "name email" }
  ]);
  return request;
}
async function updateDraft(id, actor, input) {
  const request = await visibleRequest(id, actor);
  assertOwner(request, actor);
  expectedState(request, "DRAFT", "Only DRAFT requests can be edited");
  const fields = Object.keys(input || {});
  if (fields.some(function(field) { return !editableFields.includes(field); })) {
    throw fail(400, "Only loanType, amount, tenureMonths and purpose can be edited");
  }
  if (!fields.length) throw fail(400, "No fields provided to update");
  const update = {};
  fields.forEach(function(field) { update[field] = input[field]; });
  const saved = await Request.findOneAndUpdate(
    { _id: request._id, user: actor._id, status: "DRAFT", ...queryVisible },
    { $set: update },
    { new: true, runValidators: true }
  ).exec();
  if (!saved) throw fail(409, "Only DRAFT requests can be edited");
  return saved;
}
async function transitionOwner(id, actor, action) {
  const request = await visibleRequest(id, actor);
  assertOwner(request, actor);
  let expected;
  let message;
  let fields;
  if (action === "submit") {
    expected = "DRAFT";
    message = "Only DRAFT requests can be submitted";
    fields = { status: "PENDING", submittedAt: new Date() };
  } else if (action === "discard") {
    expected = "DRAFT";
    message = "Only DRAFT requests can be discarded";
    fields = { isDeleted: true, deletedAt: new Date() };
  } else {
    expected = "PENDING";
    message = "Only PENDING requests can be cancelled";
    fields = { status: "CANCELLED" };
  }
  expectedState(request, expected, message);
  const saved = await Request.findOneAndUpdate(
    { _id: request._id, user: actor._id, status: expected, ...queryVisible },
    { $set: fields },
    { new: true, runValidators: true }
  ).exec();
  if (!saved) throw fail(409, message);
  return saved;
}
async function decide(id, admin, input) {
  const request = await visibleRequest(id, admin);
  expectedState(request, "PENDING", "Only PENDING requests can be approved or rejected");
  if (!["APPROVED", "REJECTED"].includes(input.status)) {
    throw fail(400, "Status must be APPROVED or REJECTED");
  }
  const remarks = typeof input.remarks === "string" ? input.remarks.trim() : "";
  if (input.status === "REJECTED" && !remarks) {
    throw fail(400, "Remarks are required when rejecting a request");
  }
  if (remarks.length > 300) throw fail(400, "Validation failed", ["Remarks must be 300 characters or fewer"]);
  const saved = await Request.findOneAndUpdate(
    { _id: request._id, status: "PENDING", ...queryVisible },
    {
      $set: {
        status: input.status,
        reviewedBy: admin._id,
        reviewedAt: new Date(),
        remarks: remarks
      }
    },
    { new: true, runValidators: true }
  ).exec();
  if (!saved) throw fail(409, "Only PENDING requests can be approved or rejected");
  return saved;
}

module.exports = { create, decide, get, listAll, listMine, transitionOwner, updateDraft };
