export function notFoundHandler(_req, res) {
  res.status(404).json({ error: "Route not found." });
}

export function errorHandler(error, _req, res, _next) {
  if (error.name === "ValidationError" || error.name === "CastError") {
    return res.status(400).json({ error: error.message });
  }
  if (error.code === 11000) return res.status(409).json({ error: "A conflicting record already exists." });
  console.error(error);
  return res.status(500).json({ error: "An unexpected server error occurred." });
}
