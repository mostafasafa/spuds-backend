# Spuds Backend (REST API)

Spuds is a food-ordering web application for a single baked-potato restaurant. Customers browse the menu, build their own loaded potato with live pricing, add items to a cart, place pickup or delivery orders and follow the order status, which refreshes automatically. Restaurant staff use an admin dashboard to manage the menu, toppings, orders and user accounts.

This repository is the **backend**: a versioned REST API (`/api/v1`) built with Node.js and Express, storing data in MySQL. It follows the structure of the class base project: routes → middlewares → controllers, and the controllers run the SQL queries. It uses JWTs in HttpOnly cookies for sessions and runs locally over HTTP. The order tracking page and the admin dashboard refresh the order status automatically every few seconds. All data exchange with the frontend is JSON.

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
| express-rate-limit | Limits login attempts (5 per minute per IP) and API flooding |
| dotenv | Loads secrets from `.env` |

Unit tests use Node's built-in test runner (`node:test`), so no extra package is needed.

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
3. **Create `.env`**: copy `.env.example` to `.env` and fill in your MySQL user, password and a long random `JWT_SECRET`. Never commit `.env`.
4. **Put the frontend next to the backend** (`../spuds-frontend`) so Express can serve it (`FRONTEND_DIR` in `.env`).
5. **Start the server**:
   ```bash
   npm start
   ```
   Open `http://localhost:5000`.
6. **Add the starter data**: open `database/sample-data.sql` in MySQL Workbench and run it once. It adds the menu items and toppings.
7. **Create the admin account**: sign up on the website with `admin@spuds.com`, then run the last line of `sample-data.sql`:
   ```sql
   UPDATE USERS SET ROLE = 'admin' WHERE EMAIL = 'admin@spuds.com';
   ```
8. **Run the unit tests**:
   ```bash
   npm test
   ```
9. **Postman**: import `postman/Spuds_API.postman_collection.json` and set `adminEmail` / `adminPassword` to your admin account. Postman keeps the login cookie automatically.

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
| GET | /api/v1/countdown | Public (bonus: release countdown) |

## Folder structure

```
server.js            creates the tables, then starts the server on http://localhost:5000
index.js             Express app: middleware order and routes
db.js                MySQL pool and CREATE TABLE statements
routes/              URL + method -> middlewares -> controller
middlewares/         verifyToken, verifyRole, validation, rate limits, request log, errors
controllers/         request/response logic, status codes and the SQL queries (? placeholders)
utils/               JWT signing, validators, pricing, order status rules
database/            schema.sql and sample-data.sql for MySQL Workbench
tests/               unit tests (node --test)
postman/             Postman collection
```

## Security summary

- Passwords hashed with bcrypt (cost 12); hashes are never returned by the API.
- JWT (2 hours) in a cookie with `HttpOnly`, `SameSite=Strict` and `maxAge`. `secure` is `false` because the app runs locally on HTTP; it must be `true` in production over HTTPS.
- Role-based access: `verifyToken` (401) then `verifyRole` (403); customers can only read their own orders.
- Every query uses placeholders; registration uses a prepared statement; orders are saved in a transaction.
- Server-side validation of every input and server-side price calculation.
- Login rate limit (5/min/IP) and general API rate limit.
- The frontend is served by the same server (same origin), so no CORS is needed.
- **Bonus: token behaviour.** At login the server builds a fingerprint of the browser (User-Agent), the machine (IP address) and the origin, hashes it with Node's built-in `crypto` module (`utils/fingerprint.js`) and stores it in the JWT. `verifyToken` rebuilds the fingerprint on every request, so a token copied to another browser, machine or website is rejected with 401. No extra package is used.
- **Bonus: countdown timer.** `GET /api/v1/countdown` calculates the time left until *Avengers: Doomsday* opens in Egypt (17 December 2026, Cairo time) with the server clock (`utils/countdown.js`). The home page shows it and counts down with `performance.now()`, re-syncing with the server every minute, so changing the device's date or time does not change the countdown.
