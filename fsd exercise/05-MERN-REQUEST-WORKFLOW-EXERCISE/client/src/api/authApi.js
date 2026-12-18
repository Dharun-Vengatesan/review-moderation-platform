import { client } from "./axiosClient";

export async function register(values) {
  return (await client.post("/auth/register", values, { skipAuthRedirect: true })).data;
}
export async function login(values) {
  return (await client.post("/auth/login", values, { skipAuthRedirect: true })).data;
}
export async function me(skipRedirect = false) {
  return (await client.get("/auth/me", { skipAuthRedirect: skipRedirect })).data;
}
export async function logout() {
  return (await client.post("/auth/logout", {}, { skipAuthRedirect: true })).data;
}
