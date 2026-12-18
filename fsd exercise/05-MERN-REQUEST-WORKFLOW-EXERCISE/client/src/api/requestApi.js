import { client } from "./axiosClient";

export async function listMine() {
  return (await client.get("/requests/my")).data;
}
export async function listAll() {
  return (await client.get("/requests")).data;
}
export async function getRequest(id) {
  return (await client.get("/requests/" + encodeURIComponent(id))).data;
}
export async function createDraft(values) {
  return (await client.post("/requests", values)).data;
}
export async function updateDraft(id, values) {
  return (await client.patch("/requests/" + encodeURIComponent(id), values)).data;
}
export async function submitDraft(id) {
  return (await client.patch("/requests/" + encodeURIComponent(id) + "/submit")).data;
}
export async function discardDraft(id) {
  return (await client.delete("/requests/" + encodeURIComponent(id))).data;
}
export async function cancelRequest(id) {
  return (await client.patch("/requests/" + encodeURIComponent(id) + "/cancel")).data;
}
export async function decideRequest(id, values) {
  return (await client.patch("/requests/" + encodeURIComponent(id) + "/status", values)).data;
}
