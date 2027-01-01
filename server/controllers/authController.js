require("dotenv").config();
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const { pool, withTransaction } = require("../config/db");
const { HttpError } = require("../errors");

async function login(username, password) {
  // const { username, password } = req.body;

  if (!username || !password) {
    throw new HttpError(400, "Please provide an email and password");
  }
  Validate.username(username);
  Validate.password(password);
  return withTransaction(async (conn) => {
    const [[admin]] = await conn.query(
      "SELECT * FROM usuarios WHERE username = ?",
      [username],
    );

    // console.log(admin);
    if (!admin || !(await bcrypt.compare(password, admin.password_hash))) {
      throw new HttpError(401, "invalid credentials");
    }

    const token = jwt.sign({ id: admin.id }, process.env.SECRET_JWT_KEY, {
      expiresIn: "1hr",
    });
    return token;
  });
}
async function create(username, password) {
  // const { username, password } = req.body;

  Validate.username(username);
  Validate.password(password);

  return withTransaction(async (conn) => {
    const [user] = await conn.query(
      `SELECT username FROM usuarios WHERE username = ?`,
      [username],
    );
    if (user.length > 0) {
      return {
        error: "user already exists",
      };
    }
    const passwordHashed = await bcrypt.hash(password, 12);
    await conn.query(
      `INSERT INTO usuarios(username, password_hash) VALUES(?, ?)`,
      [username, passwordHashed],
    );
    return {
      message: "register successful",
    };
  });

  // const jwt = await jwt.sign();
}

class Validate {
  static username(username) {
    if (typeof username !== "string")
      throw new HttpError("Username must be a string");
    if (username.length < 3)
      throw new HttpError("Username must be at least 3 characters long");
  }
  static password(password) {
    if (typeof password !== "string")
      throw new HttpError("Password must be a string");
    if (password.length < 6)
      throw new HttpError("Password must be at least 6 characters long");
  }
}

module.exports = {
  login,
  create,
};
