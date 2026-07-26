# UrlShortner

A full-stack URL shortening service built with Node.js, Express, MongoDB (Mongoose), and EJS. It lets registered users generate short links for long URLs, tracks every visit to a short link, and includes a role-based admin panel for viewing all links created across the platform.

> Repository: [LavishMehta35/UrlShortner](https://github.com/LavishMehta35/UrlShortner)


 Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [How It Works](#how-it-works)
- [Authentication & Authorization](#authentication--authorization)
- [Data Models](#data-models)
- [API & Route Reference](#api--route-reference)
- [Getting Started](#getting-started)
- [Environment & Configuration](#environment--configuration)
- [Known Limitations / Security Notes](#known-limitations--security-notes)
- [Suggested Improvements](#suggested-improvements)
- [License](#license)

## Features
- 🔗 **Shorten URLs** — Submit a long URL and receive a unique short ID that redirects to it.
- 📊 **Click Analytics** — Every visit to a short link is timestamped and stored, so you can see total clicks and full visit history per link.
- 👤 **User Accounts** — Sign up and log in with name, email, and password.
- 🔐 **Cookie-based Sessions** — Auth state is carried via a signed JWT stored in an HTTP-only cookie (no server-side session store required).
- 🛡️ **Role-Based Access Control** — Two roles, `NORMAL` and `ADMIN`, gate access to different parts of the app.
- 🧑‍💼 **Admin Dashboard** — Admins can view every shortened URL created by every user; normal users only see their own links.
- 🖥️ **Server-Rendered Views** — Uses EJS templates (`home`, `login`, `signup`, `admin`) for a lightweight, no-build-step frontend.

## Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js |
| Web framework | [Express 5](https://expressjs.com/) |
| Database | MongoDB |
| ODM | [Mongoose](https://mongoosejs.com/) |
| Templating | [EJS](https://ejs.co/) |
| Auth tokens | [jsonwebtoken](https://www.npmjs.com/package/jsonwebtoken) |
| Cookies | [cookie-parser](https://www.npmjs.com/package/cookie-parser) |
| Short ID generation | [short-id](https://www.npmjs.com/package/short-id) |
| Dev tooling | [nodemon](https://www.npmjs.com/package/nodemon) |

## Project Structure

```
UrlShortner/
├── connect.js              # MongoDB connection helper (Mongoose)
├── index.js                 # App entry point — Express setup, routes, redirect handler
├── controllers/
│   ├── url.js               # Business logic for creating short URLs & fetching analytics
│   └── user.js               # Business logic for signup & login
├── middleware/
│   └── auth.js               # checkForAuthorization + restrictTo (RBAC guard)
├── models/
│   ├── url.js                 # Mongoose schema for shortened URLs
│   └── user.js                # Mongoose schema for users
├── routes/
│   ├── staticRouter.js       # Page routes: "/", "/admin/urls", "/signup", "/login"
│   ├── url.js                  # "/url" API routes (create + analytics)
│   └── user.js                 # "/user" API routes (signup + login)
├── services/
│   └── auth.js                # JWT sign/verify helpers (setUser / getUser)
├── views/
│   ├── home.ejs                # Dashboard — list of the user's shortened URLs
│   ├── admin.ejs                # Admin dashboard — all URLs across all users
│   ├── login.ejs                # Login form
│   └── signup.ejs               # Signup form
├── package.json
└── package-lock.json
```

## How It Works

1. **A user signs up** (`POST /user`) with name, email, and password. The password is currently stored as **plain text** in MongoDB (see [Security Notes](#known-limitations--security-notes)).
2. **A user logs in** (`POST /user/login`). If the credentials match a document in the `users` collection, the server signs a JWT containing the user's `id`, `email`, and `role`, and sets it as an HTTP-only cookie named `uid` (valid for 7 days).
3. **Every request** passes through `checkForAuthorization` middleware, which reads the `uid` cookie, verifies the JWT, and attaches the decoded payload to `req.user` (or `null` if absent/invalid).
4. **Protected routes** are wrapped in `restrictTo([...roles])`, which redirects unauthenticated users to `/login` and blocks users whose role isn't in the allowed list.
5. **Creating a short link** (`POST /url`) generates a random short ID via `short-id`, and saves a document containing the short ID, the target `redirectURL`, an empty `visitHistory` array, and the creating user's ID.
6. **Visiting a short link** (`GET /:shortId`) looks the link up by `shortId`, pushes a new timestamp into its `visitHistory`, and issues a redirect (`302`) to the original URL.
7. **Analytics** (`GET /url/analytics/:shortId`) returns the total click count and full visit history for a given short link as JSON.
8. **Admins** can hit `/admin/urls` to see every shortened URL in the system, while normal users only see links they personally created (filtered via `createdBy`).

## Authentication & Authorization

- Auth is stateless: no session store, just a signed JWT in a cookie.
- `services/auth.js` exposes:
  - `setUser(user)` — signs a JWT with `{ id, email, role }`.
  - `getUser(token)` — verifies and decodes a JWT, returning `null` on failure.
- `middleware/auth.js` exposes:
  - `checkForAuthorization` — runs on every request, populates `req.user`.
  - `restrictTo(roles)` — route guard factory; used like `restrictTo(["NORMAL", "ADMIN"])` or `restrictTo(["ADMIN"])`.
- Two roles exist: `NORMAL` (default for new signups) and `ADMIN`.

## Data Models

### `User` (`models/user.js`)

| Field | Type | Notes |
|---|---|---|
| `name` | String | required |
| `email` | String | required, unique |
| `password` | String | required *(stored in plain text — see notes)* |
| `role` | String | required, defaults to `"NORMAL"` |
| `timestamps` | — | Mongoose-managed `createdAt` / `updatedAt` |

### `URL` (`models/url.js`)

| Field | Type | Notes |
|---|---|---|
| `shortId` | String | required, unique — the short link identifier |
| `redirectURL` | String | required — the original long URL |
| `visitHistory` | Array<{ timestamps: Number }> | one entry appended per visit |
| `createdBy` | ObjectId (ref: `users`) | owner of the link |
| `timestamps` | — | Mongoose-managed `createdAt` / `updatedAt` |

## API & Route Reference

### Page routes (`routes/staticRouter.js`)

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/` | `NORMAL`, `ADMIN` | Renders `home.ejs` with the current user's URLs |
| GET | `/admin/urls` | `ADMIN` | Renders `home.ejs` with **all** URLs in the system |
| GET | `/signup` | Public | Renders the signup form |
| GET | `/login` | Public | Renders the login form |

### User routes (`routes/user.js`, mounted at `/user`)

| Method | Path | Description |
|---|---|---|
| POST | `/user` | Create a new user account |
| POST | `/user/login` | Authenticate and receive a `uid` auth cookie |

### URL routes (`routes/url.js`, mounted at `/url`, requires `NORMAL` or `ADMIN`)

| Method | Path | Description |
|---|---|---|
| POST | `/url` | Create a new shortened URL from `{ url: "<long-url>" }` in the request body |
| GET | `/url/analytics/:shortId` | Get click analytics for a given short link |

### Redirect route (`index.js`)

| Method | Path | Description |
|---|---|---|
| GET | `/:shortId` | Looks up the short link and redirects to its `redirectURL`, logging a visit |

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18+ recommended)
- A running **MongoDB** instance (local or Atlas)

### Installation

```bash
git clone https://github.com/LavishMehta35/UrlShortner.git
cd UrlShortner
npm install
```

### Running the app

The app currently connects to a hardcoded local MongoDB URI (`mongodb://127.0.0.1:27017/urlShortner-app`) inside `index.js`. Make sure MongoDB is running locally on the default port, then start the server:

```bash
npm start
```

This runs `nodemon index.js` and starts the server on **port 7003**. Visit:

```
http://localhost:7003
```

You'll be redirected to `/login` if you aren't authenticated yet — sign up first at `/signup`.

## Environment & Configuration

The project doesn't currently use a `.env` file or `dotenv` package — configuration values are hardcoded directly in the source:

| Value | Location | Current value |
|---|---|---|
| Server port | `index.js` | `7003` |
| MongoDB URI | `index.js` | `mongodb://127.0.0.1:27017/urlShortner-app` |
| JWT secret | `services/auth.js` | hardcoded string literal |

If you fork or deploy this project, it's strongly recommended to move all three of these into environment variables (see notes below).

## Known Limitations / Security Notes

This project is a great learning/reference implementation, but a few things should be addressed before any real-world or production use:

- **Passwords are stored in plain text.** `controllers/user.js` saves `req.body.password` directly with no hashing (e.g. bcrypt/argon2), and login does a plain equality lookup (`User.findOne({ email, password })`).
- **JWT secret is hardcoded** in `services/auth.js` rather than pulled from an environment variable — this should never be committed to source control in a real deployment.
- **MongoDB URI and port are hardcoded** in `index.js` instead of configurable via environment variables.
- **No input validation/sanitization** on signup, login, or URL-creation payloads.
- **`restrictTo` middleware doesn't `return` after redirecting** unauthenticated users in one branch, which could allow execution to continue past the redirect in edge cases — worth a defensive `return` there.
- **No rate limiting** on link creation or login attempts.

## Suggested Improvements

- Hash passwords with `bcrypt` before saving/comparing.
- Move secrets/config (`JWT_SECRET`, `MONGO_URI`, `PORT`) into a `.env` file using `dotenv`.
- Add request validation (e.g. with `zod` or `joi`).
- Add a custom-alias option when creating short URLs.
- Add expiry dates for links.
- Add pagination to the admin dashboard for large datasets.
- Add automated tests (Jest/Mocha + Supertest).

## License

Licensed under **ISC** (as declared in `package.json`).
