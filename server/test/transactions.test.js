import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { createApp } from "../src/app.js";

const id = "507f1f77bcf86cd799439011";
const record = {
  _id: id,
  description: "Groceries",
  amount: 25.5,
  type: "expense",
  category: "Food",
  date: new Date("2026-01-10T00:00:00.000Z")
};

function makeApp(overrides = {}) {
  const model = {
    find: () => ({ sort: () => ({ lean: async () => [record] }) }),
    create: async (value) => ({ _id: id, ...value }),
    findByIdAndUpdate: async (_id, value) => ({ ...record, ...value }),
    findByIdAndDelete: async () => record,
    ...overrides
  };
  return createApp({ transactionModel: model });
}

test("creates a valid transaction and normalizes text", async () => {
  const response = await request(makeApp()).post("/api/transactions").send({
    description: "  Groceries ",
    amount: "25.5",
    type: "expense",
    category: " Food ",
    date: "2026-01-10"
  });
  assert.equal(response.status, 201);
  assert.equal(response.body.description, "Groceries");
  assert.equal(response.body.amount, 25.5);
  assert.equal(response.body.category, "Food");
});

test("rejects missing and invalid transaction fields", async () => {
  const response = await request(makeApp()).post("/api/transactions").send({
    description: " ",
    amount: -1,
    type: "transfer",
    category: "Food",
    date: "not-a-date"
  });
  assert.equal(response.status, 400);
  assert.ok(response.body.details.length >= 3);
});

test("lists transactions with filters and rejects invalid date ranges", async () => {
  const app = makeApp();
  const response = await request(app).get("/api/transactions?type=expense&from=2026-01-01");
  assert.equal(response.status, 200);
  assert.equal(response.body.length, 1);
  const invalid = await request(app).get("/api/transactions?from=2026-02-01&to=2026-01-01");
  assert.equal(invalid.status, 400);
});

test("updates and deletes a transaction and validates ids", async () => {
  const app = makeApp();
  const updated = await request(app).patch(`/api/transactions/${id}`).send({ amount: 30 });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.amount, 30);
  const deleted = await request(app).delete(`/api/transactions/${id}`);
  assert.equal(deleted.status, 204);
  const invalid = await request(app).delete("/api/transactions/nope");
  assert.equal(invalid.status, 400);
});

test("returns JSON not-found response for unknown routes", async () => {
  const response = await request(makeApp()).get("/api/no-such-route");
  assert.equal(response.status, 404);
  assert.equal(response.body.error, "Route not found.");
});
