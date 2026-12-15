const fields = ["description", "amount", "type", "category", "date"];
const types = new Set(["expense", "income"]);

export function validateTransactionInput(input, { partial = false } = {}) {
  const errors = [];
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { errors: ["Request body must be an object."], value: {} };
  }

  for (const key of Object.keys(input)) {
    if (!fields.includes(key)) errors.push(`Unknown field: ${key}.`);
  }

  const value = {};
  const required = partial ? [] : fields;
  for (const field of required) {
    if (!(field in input)) errors.push(`${field} is required.`);
  }

  for (const field of fields) {
    if (!(field in input)) continue;
    const raw = input[field];
    if (field === "description" || field === "category") {
      if (typeof raw !== "string" || !raw.trim()) {
        errors.push(`${field} must be a non-empty string.`);
      } else if (raw.trim().length > (field === "description" ? 120 : 40)) {
        errors.push(`${field} must be at most ${field === "description" ? 120 : 40} characters.`);
      } else {
        value[field] = raw.trim();
      }
    } else if (field === "amount") {
      const amount = typeof raw === "number" ? raw : Number(raw);
      if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000_000) {
        errors.push("amount must be a number greater than 0 and at most 1000000000.");
      } else {
        value.amount = amount;
      }
    } else if (field === "type") {
      if (!types.has(raw)) errors.push("type must be either expense or income.");
      else value.type = raw;
    } else if (field === "date") {
      const date = new Date(raw);
      if (typeof raw !== "string" || !raw.trim() || Number.isNaN(date.getTime())) {
        errors.push("date must be a valid date.");
      } else {
        value.date = date;
      }
    }
  }
  return { errors, value };
}
