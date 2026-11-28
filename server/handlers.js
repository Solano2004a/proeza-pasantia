class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Known MySQL errors -> friendly HTTP responses
const MYSQL_ERRORS = {
  ER_DUP_ENTRY: [409, "A record with that unique value already exists"],
  ER_BAD_NULL_ERROR: [400, "A required field is missing or null"],
  ER_DATA_TOO_LONG: [400, "A value is too long for its column"],
  ER_TRUNCATED_WRONG_VALUE: [
    400,
    "A value has an invalid format (dates must be YYYY-MM-DD)",
  ],
  ER_TRUNCATED_WRONG_VALUE_FOR_FIELD: [400, "A value has an invalid format"],
  ER_WARN_DATA_OUT_OF_RANGE: [400, "A value is out of range"],
  ER_NO_REFERENCED_ROW_2: [400, "Referenced profile does not exist"],
};

// Wraps async route handlers so rejected promises reach the error handler (Express 4)
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

function notFoundHandler(req, res) {
  res
    .status(404)
    .json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message });
  }
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON body" });
  }
  if (MYSQL_ERRORS[err.code]) {
    const [status, message] = MYSQL_ERRORS[err.code];
    return res.status(status).json({ error: message, detail: err.sqlMessage });
  }
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
}

module.exports = { HttpError, asyncHandler, notFoundHandler, errorHandler };
