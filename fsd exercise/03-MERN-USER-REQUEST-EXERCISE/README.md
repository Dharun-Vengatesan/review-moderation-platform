# Exercise 03: User and Loan Requests

Standalone API with cookie authentication, user roles, bank-loan request ownership and approval/rejection. Configure `.env` from `.env.example` with a random JWT secret and a separate MongoDB database.

```powershell
npm install
npm run seed:admin
npm start
```

Requests use `/api/requests`; user administration is restricted to admins. Owners can edit or cancel pending requests. Admin decisions record reviewer and timestamp. Deleting a user also deletes their requests.
