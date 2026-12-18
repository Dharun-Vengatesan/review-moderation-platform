# FSD Exercises

These are standalone implementations written from the five exercise specifications. They are not copies of the Shankar Narayan repository or the existing local project.

## Projects

1. `01-MERN-USER-MANAGEMENT-EXERCISE` — MongoDB-backed user CRUD API.
2. `02-MERN-JWT-AUTH-EXERCISE` — independent JWT-cookie authentication and role-based user API.
3. `03-MERN-USER-REQUEST-EXERCISE` — bank loan requests, ownership, review and user cascade deletion.
4. `04-MERN-AUTH-FRONTEND-EXERCISE` — React registration, login and protected profile dashboard.
5. `05-MERN-REQUEST-WORKFLOW-EXERCISE` — separate full-stack draft and loan-review workflow.

Each project has its own package manifest. Copy its `.env.example` to `.env`, set a local MongoDB connection and any required JWT secret, then run `npm install` in that project's server/API folder.

For Exercises 2, 3 and 5, use a random `JWT_SECRET` of at least 32 characters. Set the `ADMIN_*` values only when running `npm run seed:admin`, then remove `ADMIN_PASSWORD` from the environment file.

Exercise 4's Vite proxy and Vercel rewrite contain a backend URL placeholder; replace it with your Exercise 3 backend URL before using or deploying the frontend. Exercise 5 uses its own local server proxy and the same placeholder in `client/vercel.json`.
