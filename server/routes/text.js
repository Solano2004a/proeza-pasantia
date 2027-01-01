const router = require("express").Router();
const bcrypt = require("bcryptjs");
const rateLimit = require("express-rate-limit");
const db = require("../db");
const { sha256, issueTokens } = require("../tokens");

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20 });
// Compared against when the email is unknown, so response time doesn't reveal it.
const DUMMY_HASH = bcrypt.hashSync("dummy-password", 12);

const isString = (v) => typeof v === "string" && v.length > 0;

router.post("/register", limiter, async (req, res) => {
  const { name, email, password } = req.body ?? {};
  if (
    !isString(name) ||
    name.length > 100 ||
    !isString(email) ||
    email.length > 255 ||
    !/^\S+@\S+\.\S+$/.test(email) ||
    !isString(password) ||
    password.length < 8 ||
    Buffer.byteLength(password) > 72
  ) {
    return res
      .status(400)
      .json({ error: "Name, valid email and password (8-72 bytes) required" });
  }
  try {
    const hash = await bcrypt.hash(password, 12);
    const [result] = await db.execute(
      "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)",
      [name, email.toLowerCase(), hash],
    );
    res
      .status(201)
      .json({ id: result.insertId, name, email: email.toLowerCase() });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "Email already registered" });
    }
    throw err;
  }
});

router.post("/login", limiter, async (req, res) => {
  const { email, password } = req.body ?? {};
  if (!isString(email) || !isString(password)) {
    return res.status(400).json({ error: "Email and password required" });
  }
  const [[user]] = await db.execute("SELECT * FROM users WHERE email = ?", [
    email.toLowerCase(),
  ]);
  const ok = await bcrypt.compare(password, user?.password_hash ?? DUMMY_HASH);
  if (!user || !ok)
    return res.status(401).json({ error: "Invalid credentials" });
  res.json(await issueTokens(user));
});

// Rotation: each refresh token works only once.
router.post("/refresh", async (req, res) => {
  const { refreshToken } = req.body ?? {};
  if (!isString(refreshToken))
    return res.status(400).json({ error: "refreshToken required" });
  const hash = sha256(refreshToken);

  const [[row]] = await db.execute(
    `SELECT t.user_id, t.revoked_at, t.expires_at > NOW() AS active, u.role
     FROM refresh_tokens t JOIN users u ON u.id = t.user_id
     WHERE t.token_hash = ?`,
    [hash],
  );
  if (!row || !row.active)
    return res.status(401).json({ error: "Invalid refresh token" });

  const [update] = await db.execute(
    "UPDATE refresh_tokens SET revoked_at = NOW() WHERE token_hash = ? AND revoked_at IS NULL",
    [hash],
  );
  if (update.affectedRows === 0) {
    // A used token came back: possible theft, so end every session.
    await db.execute(
      "UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = ? AND revoked_at IS NULL",
      [row.user_id],
    );
    return res.status(401).json({ error: "Refresh token reuse detected" });
  }
  res.json(await issueTokens({ id: row.user_id, role: row.role }));
});

router.post("/logout", async (req, res) => {
  const { refreshToken } = req.body ?? {};
  if (isString(refreshToken)) {
    await db.execute(
      "UPDATE refresh_tokens SET revoked_at = NOW() WHERE token_hash = ? AND revoked_at IS NULL",
      [sha256(refreshToken)],
    );
  }
  res.status(204).end();
});

module.exports = router;
