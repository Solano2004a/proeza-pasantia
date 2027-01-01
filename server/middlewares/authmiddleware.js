const jwt = require("jsonwebtoken");
require("dotenv").config();
const AuthMiddleWare = (req, res, next) => {
  const token = req.header("Authorization").replace("Bearer ", "");
  if (!token) {
    return res.status(401).json("Access denied, bearer token was not provided");
  }
  try {
    const decoded = jwt.verify(token, process.env.SECRET_JWT_KEY);
    req.user = decoded;
    next();
  } catch (e) {
    return res.json({ message: `Failed to authenticate: ${e}` });
  }
};

module.exports = AuthMiddleWare;
