export function Message({ error, children }) {
  if (!children) return null;
  return <p role={error ? "alert" : "status"} className={error ? "message-error" : "message-success"}>{children}</p>;
}
export function Loading({ children = "Loading..." }) {
  return <p role="status">{children}</p>;
}
