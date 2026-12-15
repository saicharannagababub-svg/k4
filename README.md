# Pennywise — Personal Spending Tracker

Pennywise is a small MERN app for keeping a clear record of everyday income and expenses. Add, update, and remove transactions, filter by type or category, and see the net balance and totals for the activity currently shown.

## Features

- Record income and expenses with a description, amount, category, and date.
- Edit or delete existing transactions.
- Filter the transaction list by income/expense and category.
- See income, spending, and net balance totals update with the current filter.
- Validate transaction data in the API and show loading, empty, and error states in the UI.

## Requirements

- Node.js 20.19 or newer and npm.
- MongoDB running locally, or a MongoDB connection string.

## Run locally

1. Copy `.env.example` to `.env` and set `MONGODB_URI` to your MongoDB connection string.
2. Install dependencies from the project root:

   ```sh
   npm install
   ```

3. Start the API and React development server in separate terminals:

   ```sh
   npm run dev
   ```

   ```sh
   npm run dev --workspace client
   ```

4. Open the Vite URL printed in the client terminal (normally `http://localhost:5173`). The Vite dev server proxies `/api` requests to the API on port 5000.

The API also accepts `PORT` and `CLIENT_ORIGIN` from `.env`. For a separately hosted frontend, set `VITE_API_URL` to the API base URL when building the client.

## API

- `GET /api/health` — health check.
- `GET /api/transactions` — list transactions; optional `type`, `category`, `from`, and `to` query filters.
- `POST /api/transactions` — create a transaction.
- `PATCH /api/transactions/:id` — update one or more transaction fields.
- `DELETE /api/transactions/:id` — remove a transaction.

Amounts must be positive and no greater than 1,000,000,000. Descriptions and categories are required and length-limited. Dates must be valid; transaction types are `expense` or `income`. Validation errors return HTTP 400 with a JSON error message.

## Test and build

From the project root:

```sh
npm test
npm run build
```

The API tests use an in-memory model stub and do not require a running MongoDB. The frontend build produces static files in `client/dist`.

## Limitations

This is a single-user starter app without authentication, multi-user isolation, recurring transactions, export, or deployment configuration. It stores amounts as JavaScript numbers, so it is intended for simple personal tracking rather than accounting-grade financial calculations. The API requires MongoDB to be available for persisted workflows.
