# Exercise 04: Frontend Authentication

React/Vite authentication client for the Exercise 3 API. Replace the backend placeholder in `vite.config.js` and `vercel.json` with your deployed API URL.

```powershell
npm install
npm run dev
npm run build
```

The browser uses the server's HttpOnly cookie and restores the session through `/api/auth/me`; it never reads or stores the JWT.
