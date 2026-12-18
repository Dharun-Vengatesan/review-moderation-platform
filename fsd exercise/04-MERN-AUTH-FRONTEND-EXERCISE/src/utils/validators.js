const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*[^A-Za-z0-9]).{8,}$/;

export function validateRegistration(values) {
  const errors = [];
  if (!values.name.trim()) errors.push("Name is required");
  if (!emailPattern.test(values.email.trim())) errors.push("Enter a valid email address");
  if (!passwordPattern.test(values.password)) {
    errors.push("Password must be at least 8 characters and include uppercase, lowercase and special characters");
  }
  const age = Number(values.age);
  if (!Number.isInteger(age) || age < 18) errors.push("Age must be a whole number of 18 or above");
  return errors;
}

export function validateLogin(values) {
  const errors = [];
  if (!emailPattern.test(values.email.trim())) errors.push("Enter a valid email address");
  if (!values.password) errors.push("Password is required");
  return errors;
}

export function messageFromError(error) {
  if (!error.response) return "Cannot reach the server. Please try again.";
  return error.response.data && error.response.data.message
    ? error.response.data.message
    : "The request could not be completed.";
}
