const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*[^A-Za-z0-9]).{8,}$/;
const loanTypes = ["HOME", "PERSONAL", "EDUCATION", "VEHICLE"];

export function validateRegistration(values) {
  const errors = [];
  if (!values.name.trim()) errors.push("Name is required");
  if (!emailPattern.test(values.email.trim())) errors.push("Enter a valid email address");
  if (!passwordPattern.test(values.password)) errors.push("Password must meet the password requirements");
  if (!Number.isInteger(Number(values.age)) || Number(values.age) < 18) errors.push("Age must be a whole number of 18 or above");
  return errors;
}
export function validateLogin(values) {
  const errors = [];
  if (!emailPattern.test(values.email.trim())) errors.push("Enter a valid email address");
  if (!values.password) errors.push("Password is required");
  return errors;
}
export function validateRequest(values) {
  const errors = [];
  if (!loanTypes.includes(values.loanType)) errors.push("Choose a valid loan type");
  const amount = Number(values.amount);
  if (!Number.isFinite(amount) || amount < 10000 || amount > 10000000) {
    errors.push("Amount must be between 10,000 and 10,000,000");
  }
  const tenure = Number(values.tenureMonths);
  if (!Number.isInteger(tenure) || tenure < 6 || tenure > 360) {
    errors.push("Tenure must be a whole number from 6 to 360 months");
  }
  const purpose = values.purpose.trim();
  if (purpose.length < 10 || purpose.length > 200) errors.push("Purpose must be 10 to 200 characters");
  return errors;
}
export function messageFromError(error) {
  if (!error.response) return "Cannot reach the server. Please try again.";
  return error.response.data && error.response.data.message
    ? error.response.data.message
    : "The request could not be completed.";
}
