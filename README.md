# CareNest

CareNest is an Express, MongoDB and EJS application for parents to discover verified babysitters and request childcare bookings.

## Run locally

1. Install Node.js and start a local MongoDB server.
2. Copy `.env.example` to `.env` and set a private `JWT_SECRET`. If you skip this in local development, the app creates a temporary key for that run; tokens will stop working when the server restarts. Production requires a stable `JWT_SECRET`.
3. Run `npm install` and `npm run dev`.
4. Open `http://localhost:3000`.

Run the automated checks with `npm test`. During local development, registration returns a signed email verification token and password reset requests return a signed reset token when the account exists. These tokens are omitted in production; configure an email provider before enabling those flows for production use.

The first admin can be created with `node seed.js admin@example.com a-strong-password`.

## Pages

- `/` — overview and getting started
- `/sitters` — search verified sitters and request a booking
- `/register` and `/login` — parent/sitter account creation and sign-in
- `/dashboard` — current user profile and booking history

The JSON sitter search is available at `/api/sitters`; authentication and booking APIs remain under `/auth`, `/users`, and `/bookings`.
