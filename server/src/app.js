import express from "express";
import cors from "cors";
import Transaction from "./models/transaction.js";
import { createTransactionRouter } from "./routes/transactions.js";
import { errorHandler, notFoundHandler } from "./middleware/error-handler.js";

export function createApp({ transactionModel = Transaction, clientOrigin = process.env.CLIENT_ORIGIN || "http://localhost:5173" } = {}) {
  const app = express();
  app.use(cors({ origin: clientOrigin }));
  app.use(express.json({ limit: "20kb" }));
  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
  app.use("/api/transactions", createTransactionRouter(transactionModel));
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
