# Spuds Backend (REST API)

Spuds is a food-ordering web application for a single baked-potato restaurant. Customers browse the menu, build their own loaded potato with live pricing, add items to a cart, place pickup or delivery orders and follow the order status live. Restaurant staff use an admin dashboard to manage the menu, toppings, orders and user accounts.

This repository is the **backend**: a versioned REST API (`/api/v1`) built with Node.js and Express, storing data in MySQL. It follows the MVC pattern (routes → middlewares → controllers → models), uses JWTs in secure HttpOnly cookies for sessions, serves everything over **HTTPS**, and pushes live order updates to the browser with **WebSockets**. All data exchange with the frontend is JSON.

Frontend repository: `spuds-frontend` (link in the project report).

## Third-party packages

Only packages used in the module labs are installed:

| Package | Why it is used |
|---|---|
| express | Web framework: routing and middleware |
| mysql2 | MySQL driver with connection pool, placeholders and prepared statements |
| bcrypt | Password hashing with salt (cost 12) |
| jsonwebtoken | Signs and verifies the login JWT |
| cookie-parser | Reads cookies in `req.cookies` |
| cors | Allows only the frontend origin, with credentials |
| express-rate-limit | Limits login attempts (5 per minute per IP) and API flooding |
| dotenv | Loads secrets from `.env` |

HTTPS, WebSockets, logging and unit tests use **built-in Node.js modules only** (`https`, `http`, `crypto`, `fs`, `node:test`). No extra package is needed for them.

## Steps to run

1. **Install** Node.js (v22) and MySQL Server, then install packages:
   ```bash
   npm install
   ```
2. **Create the database** in MySQL Workbench:
   ```sql
   CREATE DATABASE IF NOT EXISTS spuds;
   ```
   The tables are created automatically when the server starts (the same SQL is in `database/schema.sql`).
3. **Create `.env`**: copy `.env.example` to `.env` and fill in your MySQL user, password, a long random `JWT_SECRET` and the admin account. Never commit `.env`.
4. **Create the HTTPS certificate** (self-signed, for local development). From the project folder (Git Bash on Windows includes `openssl`):
   ```bash
   mkdir certs
   openssl req -x509 -newkey rsa:2048 -nodes -keyout certs/key.pem -out certs/cert.pem -days 365 -subj "/CN=localhost" -addext "subjectAltName=DNS:localhost,IP:127.0.0.1"
   ```
   `certs/` is in `.gitignore`, so the private key is never pushed.
5. **Put the frontend next to the backend** (`../spuds-frontend`) so Express can serve it (`FRONTEND_DIR` in `.env`).
6. **Start the server**:
   ```bash
   npm start
   ```
   - App + API: `https://localhost:5443` (accept the browser warning once, because the certificate is self-signed)
   - WebSocket: `wss://localhost:5443/ws`
   - `http://localhost:5000` only redirects to HTTPS (301)
7. **Run the unit tests**:
   ```bash
   npm test
   ```
8. **Postman**: import `postman/Spuds_API.postman_collection.json`. Turn off *Settings → General → SSL certificate verification* (self-signed certificate). Postman keeps the login cookie automatically.

Demo data (menu items, toppings and the admin from `.env`) is seeded on the first start.

### Cloud database (optional)

The code reads `DB_HOST` and `DB_PORT` from `.env`, so the same code runs against a cloud MySQL server. Create a MySQL instance with a cloud provider, create the `spuds` database, and put its host, port, user and password in `.env`.

## API endpoints

| Method | Endpoint | Access |
|---|---|---|
| POST | /api/v1/auth/register | Public |
| POST | /api/v1/auth/login | Public (rate limited) |
| POST | /api/v1/auth/logout | Logged in |
| GET | /api/v1/auth/me | Logged in |
| GET / PUT | /api/v1/users/me | Logged in |
| GET | /api/v1/users | Admin |
| DELETE | /api/v1/users/:id | Admin |
| GET | /api/v1/menu?category=&search= | Public |
| GET | /api/v1/menu/preference | Public (reads cookie) |
| GET | /api/v1/menu/all | Admin |
| GET | /api/v1/menu/:id | Public |
| POST / PUT / DELETE | /api/v1/menu, /api/v1/menu/:id | Admin |
| GET | /api/v1/toppings | Public |
| GET | /api/v1/toppings/all | Admin |
| POST / PUT / DELETE | /api/v1/toppings, /api/v1/toppings/:id | Admin |
| POST | /api/v1/orders | Customer |
| GET | /api/v1/orders/my | Customer |
| GET | /api/v1/orders/last, /api/v1/orders/preferences | Customer (cookies) |
| GET | /api/v1/orders/:id | Owner or admin |
| GET | /api/v1/orders?status= | Admin |
| PATCH | /api/v1/orders/:id/status | Admin |

## Folder structure

```
server.js            starts HTTPS + HTTP redirect, creates tables, seeds data
index.js             Express app: middleware order and routes
db.js                MySQL pool and CREATE TABLE statements
routes/              URL + method -> middlewares -> controller
middlewares/         verifyToken, verifyRole, validation, rate limits, logging, errors
controllers/         request/response logic and status codes
models/              SQL only, always with ? placeholders
utils/               JWT signing, cookie flags, pricing, WebSocket, security log, seed
database/schema.sql  the schema for MySQL Workbench
tests/               unit tests (node --test)
postman/             Postman collection
```

## Security summary

- Passwords hashed with bcrypt (cost 12); hashes are never returned by the API.
- JWT (2 hours) in a cookie with `HttpOnly`, `Secure`, `SameSite=Strict` and `maxAge`.
- Role-based access: `verifyToken` (401) then `verifyRole` (403); customers can only read their own orders.
- Every query uses placeholders; registration uses a prepared statement; orders are saved in a transaction.
- Server-side validation of every input and server-side price calculation.
- Login rate limit (5/min/IP) and general API rate limit.
- CORS allows only the frontend origin; WebSocket checks the Origin header and the JWT cookie.
- HTTPS for all traffic; HTTP only redirects.
- Security events are written to `logs/security.log` (no passwords or tokens).
