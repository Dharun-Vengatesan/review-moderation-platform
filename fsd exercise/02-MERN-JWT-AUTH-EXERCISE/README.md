# Exercise 02: JWT Authentication

Standalone Express/Mongoose API using an HttpOnly, SameSite=Strict cookie. Configure `.env` from `.env.example` with a random JWT secret of 32+ characters and a local MongoDB URI.

```powershell
npm install
npm run seed:admin
npm start
```

Register and login at `/api/auth/register` and `/api/auth/login`. Admin credentials are supplied only to the one-time seed script; never commit `.env`.
