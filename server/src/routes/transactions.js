import { Router } from "express";
import mongoose from "mongoose";
import { validateTransactionInput } from "../validation/transactions.js";

export function createTransactionRouter(Transaction) {
  const router = Router();

  router.get("/", async (req, res, next) => {
    try {
      const { type, category, from, to } = req.query;
      const filter = {};
      if (type !== undefined) {
        if (!["expense", "income"].includes(type)) return res.status(400).json({ error: "type must be either expense or income." });
        filter.type = type;
      }
      if (category !== undefined) {
        if (typeof category !== "string" || !category.trim()) return res.status(400).json({ error: "category must be a non-empty string." });
        filter.category = category.trim();
      }
      if (from !== undefined || to !== undefined) {
        const start = from === undefined ? undefined : new Date(from);
        const end = to === undefined ? undefined : new Date(to);
        if ((start && Number.isNaN(start.getTime())) || (end && Number.isNaN(end.getTime()))) {
          return res.status(400).json({ error: "from and to must be valid dates." });
        }
        if (start && end && start > end) return res.status(400).json({ error: "from must be earlier than or equal to to." });
        filter.date = {};
        if (start) filter.date.$gte = start;
        if (end) filter.date.$lte = end;
      }
      const transactions = await Transaction.find(filter).sort({ date: -1, createdAt: -1 }).lean();
      return res.json(transactions);
    } catch (error) {
      return next(error);
    }
  });

  router.post("/", async (req, res, next) => {
    const { errors, value } = validateTransactionInput(req.body);
    if (errors.length) return res.status(400).json({ error: "Invalid transaction.", details: errors });
    try {
      const transaction = await Transaction.create(value);
      return res.status(201).json(transaction);
    } catch (error) {
      return next(error);
    }
  });

  router.patch("/:id", async (req, res, next) => {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: "Invalid transaction id." });
    const { errors, value } = validateTransactionInput(req.body, { partial: true });
    if (errors.length) return res.status(400).json({ error: "Invalid transaction.", details: errors });
    if (Object.keys(value).length === 0) return res.status(400).json({ error: "Provide at least one transaction field to update." });
    try {
      const transaction = await Transaction.findByIdAndUpdate(req.params.id, value, {
        new: true,
        runValidators: true
      });
      if (!transaction) return res.status(404).json({ error: "Transaction not found." });
      return res.json(transaction);
    } catch (error) {
      return next(error);
    }
  });

  router.delete("/:id", async (req, res, next) => {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: "Invalid transaction id." });
    try {
      const transaction = await Transaction.findByIdAndDelete(req.params.id);
      if (!transaction) return res.status(404).json({ error: "Transaction not found." });
      return res.status(204).end();
    } catch (error) {
      return next(error);
    }
  });

  return router;
}
