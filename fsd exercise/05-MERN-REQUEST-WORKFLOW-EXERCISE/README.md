# Exercise 05: Loan Request Workflow

Independent full-stack draft/submission/review application. The Express/Mongoose backend lives in `server`; the React/Vite client lives in `client`.

Configure `server/.env` from `server/.env.example` with a distinct MongoDB URI and a random JWT secret of 32+ characters. Then run each app in its own terminal:

```powershell
cd server
npm install
npm run seed:admin
npm start
```

```powershell
cd client
npm install
npm run dev
```

For deployment, set the Render URL in `client/vercel.json`. Drafts are owner-only, discarded drafts are soft-deleted, and submitted requests can be cancelled or decided only while pending.
