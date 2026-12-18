import axios from "axios";

export const client = axios.create({
  baseURL: "/api",
  withCredentials: true,
  headers: { "Content-Type": "application/json" }
});

let expireSession = null;
export function setExpireSession(handler) {
  expireSession = handler;
}

client.interceptors.response.use(
  function(response) { return response; },
  function(error) {
    if (error.response && error.response.status === 401 &&
        !(error.config && error.config.skipAuthRedirect) && expireSession) {
      expireSession();
    }
    return Promise.reject(error);
  }
);
