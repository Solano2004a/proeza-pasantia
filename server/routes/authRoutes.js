const express = require("express");
const router = express.Router();
const auth = require("../controllers/authController");
const { wrap } = require("../config/db");

router.post(
  "/auth/login",
  wrap(async (req, res) => {
    const token = await auth.login(req.body.username, req.body.password);
    res.json({
      message: "login successful",
      token: token,
    });
  }),
);

router.post(
  "/auth/register",
  wrap(async (req, res) => {
    const result = await auth.create(req.body.username, req.body.password);
    res.json(result);
  }),
);

module.exports = router;
