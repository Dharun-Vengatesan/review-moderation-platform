# Review Moderation Platform (FSD-04)

A full-stack **MERN (MongoDB, Express.js, React, Node.js)** Review Moderation Platform where users can submit product/item reviews, moderators can approve or reject submissions, and duplicate reviews by the same user for the same item are strictly prevented at the database and backend API layers.

---

## Project Overview

- **JWT Authentication**: All review and moderation endpoints require a valid `Bearer <token>` JWT.
- **Role-Based Access Control (RBAC)**: Enforced on both Express API middleware (`USER` vs `MODERATOR`) and React Router views (`ProtectedRoute`).
- **Critical Duplicate Prevention**: Normalizes item names (`itemKey`) and enforces uniqueness on `(user, itemKey)` using both an explicit Mongoose lookup (`409 Conflict`) and a MongoDB compound unique index (`{ user: 1, itemKey: 1 }`).
- **Database Persistence**: Every user, review, and moderation decision persists in MongoDB with live database reads across all endpoints.

---

## Tech Stack Used

| Layer | Technology |
| --- | --- |
| Database | MongoDB (Mongoose ODM) |
| Backend | Node.js, Express.js, JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors` |
| Frontend | React 18, Vite, React Router DOM, Axios |
| Testing | Jest, Supertest, `mongodb-memory-server` |

---

## User Roles and Permissions

| Capability | `USER` | `MODERATOR` |
| --- | :---: | :---: |
| Register account (`POST /api/auth/register`) | Yes | No (seeded via env vars) |
| Log in (`POST /api/auth/login`) | Yes | Yes |
| Submit a review (`POST /api/reviews`) | Yes | No (`403`) |
| View own submitted reviews & live status (`GET /api/reviews/my`) | Yes | No (`403`) |
| View all submitted reviews (`GET /api/moderator/reviews`) | No (`403`) | Yes |
| Approve or reject reviews (`PATCH /api/moderator/reviews/:id`) | No (`403`) | Yes |

### Default Seeded Moderator (for local/demo evaluation)
Configured via `backend/.env`:
- **Email**: `moderator@reviewplatform.com`
- **Password**: `Moderator@123`

---

## API Endpoints

| Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Verifies API and MongoDB connection status |
| `POST` | `/api/auth/register` | Public | Registers a new `USER` account and returns JWT |
| `POST` | `/api/auth/login` | Public | Authenticates `USER` or `MODERATOR` and returns JWT |
| `GET` | `/api/auth/me` | JWT (`Any`) | Fetches the authenticated user's profile from DB |
| `POST` | `/api/reviews` | JWT (`USER`) | Submits a review (`PENDING`), rejecting duplicate `(user, itemKey)` with `409` |
| `GET` | `/api/reviews/my` | JWT (`USER`) | Lists all reviews submitted by the logged-in user with live statuses |
| `GET` | `/api/moderator/reviews` | JWT (`MODERATOR`) | Lists all reviews across users (supports `?status=PENDING\|APPROVED\|REJECTED`) |
| `PATCH` | `/api/moderator/reviews/:id` | JWT (`MODERATOR`) | Updates a review status to `APPROVED` or `REJECTED` with optional `moderationNote` |

---

## Database Schema / Collections

### `users` Collection
| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `_id` | `ObjectId` | Primary key |
| `name` | `String` | Required, trimmed (2–100 chars) |
| `email` | `String` | Required, unique, lowercase, trimmed |
| `passwordHash` | `String` | Required (`bcryptjs` hash) |
| `role` | `String` | Enum `['USER', 'MODERATOR']`, default `'USER'` |
| `createdAt` / `updatedAt` | `Date` | Managed by Mongoose `timestamps: true` |

### `reviews` Collection
| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `_id` | `ObjectId` | Primary key |
| `user` | `ObjectId` | Required, ref `'User'`, indexed |
| `itemName` | `String` | Required, trimmed (2–150 chars) |
| `itemKey` | `String` | Required, normalized (`itemName.trim().toLowerCase().replace(/\s+/g, ' ')`) |
| `rating` | `Number` | Required, integer `1..5` |
| `comment` | `String` | Required, trimmed (5–1000 chars) |
| `status` | `String` | Enum `['PENDING', 'APPROVED', 'REJECTED']`, default `'PENDING'` |
| `moderatedBy` | `ObjectId` | Nullable, ref `'User'` |
| `moderationNote` | `String` | Optional, max 300 chars |
| `createdAt` / `updatedAt` | `Date` | Managed by Mongoose `timestamps: true` |

**Unique Index**: `{ user: 1, itemKey: 1 }` (`unique: true`) guarantees no user can submit duplicate reviews for the same item even under concurrent requests.

---

## Steps to Run the Project Locally

### 1. Configure Environment Variables

**Backend (`backend/.env`)**:
```bash
cp backend/.env.example backend/.env
```
Update `MONGODB_URI` with your MongoDB Atlas URI or local MongoDB connection string, and set a strong `JWT_SECRET`.

**Frontend (`frontend/.env`)**:
```bash
cp frontend/.env.example frontend/.env
```

### 2. Install Dependencies & Run Backend

```bash
cd backend
npm install
npm run dev
```

> **Note (No local MongoDB installed?)**: You can run `npm run dev:local-db` inside `backend/` to boot a local WiredTiger MongoDB instance storing data in `backend/.mongodb-data`.

### 3. Install Dependencies & Run Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

### 4. Run Automated Backend Tests

```bash
cd backend
npm test
```

---

## Live Frontend and Backend Links

- **Live Frontend URL**: _Pending deployment (e.g., Vercel / Netlify — set `VITE_API_BASE_URL` to your deployed backend `/api` URL)_
- **Live Backend URL**: _Pending deployment (e.g., Render / Railway — set `MONGODB_URI`, `JWT_SECRET`, `CORS_ORIGIN`, and moderator seed env vars)_
"# review-moderation-platform" 
