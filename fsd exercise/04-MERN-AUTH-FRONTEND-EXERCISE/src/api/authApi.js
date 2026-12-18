import { client } from "./axiosClient";

export async function registerUser(values) {
  return (await client.post("/auth/register", values, { skipAuthRedirect: true })).data;
}
export async function loginUser(values) {
  return (await client.post("/auth/login", values, { skipAuthRedirect: true })).data;
}
export async function currentUser(skipRedirect = false) {
  return (await client.get("/auth/me", { skipAuthRedirect: skipRedirect })).data;
}
export async function logoutUser() {
  return (await client.post("/auth/logout", {}, { skipAuthRedirect: true })).data;
}
