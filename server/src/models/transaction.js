import mongoose from "mongoose";

const transactionSchema = new mongoose.Schema(
  {
    description: { type: String, required: true, trim: true, maxlength: 120 },
    amount: { type: Number, required: true, min: 0.01 },
    type: { type: String, enum: ["expense", "income"], required: true },
    category: { type: String, required: true, trim: true, maxlength: 40 },
    date: { type: Date, required: true }
  },
  { timestamps: true }
);

export default mongoose.model("Transaction", transactionSchema);
