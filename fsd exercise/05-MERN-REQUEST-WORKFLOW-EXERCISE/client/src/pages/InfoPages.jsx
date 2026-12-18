import { Link } from "react-router";

export function NotAllowedPage() {
  return <main className="panel"><h1>Not allowed</h1><p>Your account cannot open this page.</p><Link to="/requests">Back to requests</Link></main>;
}
export function NotFoundPage() {
  return <main className="panel"><h1>Page not found</h1><Link to="/">Return home</Link></main>;
}
