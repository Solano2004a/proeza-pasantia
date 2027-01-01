const express = require("express");
const { pool, wrap } = require("../config/db");
const { HttpError } = require("../errors");
const svc = require("../controllers/profilesController");
const AuthMiddleWare = require("../middlewares/authmiddleware");

const router = express.Router();

function parseId(value, name = "id") {
  if (!/^\d+$/.test(String(value)) || Number(value) < 1) {
    throw new HttpError(400, `${name} must be a positive integer`);
  }
  return Number(value);
}

// POST /api/profiles
router.post(
  "/profiles",
  AuthMiddleWare,
  wrap(async (req, res) => {
    const profile = await svc.createProfile(req.body);
    res.status(201).json(profile);
  }),
);

// GET /api/profiles
router.get(
  "/profiles",
  AuthMiddleWare,
  wrap(async (req, res) => {
    res.json(await svc.getAllProfiles(pool));
  }),
);

// GET /api/profiles/:id_profile/history
router.get(
  "/profiles/:id_profile/history",
  AuthMiddleWare,
  wrap(async (req, res) => {
    res.json(
      await svc.getHistory(parseId(req.params.id_profile, "id_profile")),
    );
  }),
);

// GET /api/profiles/:id_profile
router.get(
  "/profiles/:id_profile",
  AuthMiddleWare,
  wrap(async (req, res) => {
    const id = parseId(req.params.id_profile, "id_profile");
    const profile = await svc.getProfile(pool, id);
    if (!profile) throw new HttpError(404, `Profile ${id} not found`);
    res.json(profile);
  }),
);

// PATCH /api/profiles/:id_profile
router.patch(
  "/profiles/:id_profile",
  AuthMiddleWare,
  wrap(async (req, res) => {
    await svc.patchProfile(
      parseId(req.params.id_profile, "id_profile"),
      req.body,
    );
    res.json({ message: "profile updated successfully" });
  }),
);

// DELETE /api/profiles/:id_profile
router.delete(
  "/profiles/:id_profile",
  AuthMiddleWare,
  wrap(async (req, res) => {
    const id = parseId(req.params.id_profile, "id_profile");
    await svc.deleteProfile(id);
    res.json({ message: `Profile ${id} deleted` });
  }),
);

// POST /api/profiles/:id_profile/compromisos
router.post(
  "/profiles/:id_profile/compromisos",
  AuthMiddleWare,
  wrap(async (req, res) => {
    const id = await svc.addCompromiso(
      parseId(req.params.id_profile, "id_profile"),
      req.body,
    );
    res.status(201).json({ message: "compromiso added successfully", id });
  }),
);

// DELETE /api/profiles/:id_profile/compromisos/:id_compromiso
router.delete(
  "/profiles/:id_profile/compromisos/:id_compromiso",
  AuthMiddleWare,
  wrap(async (req, res) => {
    await svc.deleteCompromiso(
      parseId(req.params.id_profile, "id_profile"),
      parseId(req.params.id_compromiso, "id_compromiso"),
    );
    res.json({ message: "compromiso deleted successfully" });
  }),
);

// POST /api/profiles/:id_profile/licencias_conducir
router.post(
  "/profiles/:id_profile/licencias_conducir",
  AuthMiddleWare,
  wrap(async (req, res) => {
    const id = await svc.addLicencia(
      parseId(req.params.id_profile, "id_profile"),
      req.body,
    );
    res
      .status(201)
      .json({ message: "Licencia conducir added successfully to profile", id });
  }),
);

// DELETE /api/profiles/:id_profile/licencias_conducir/:id_licencia
router.delete(
  "/profiles/:id_profile/licencias_conducir/:id_licencia",
  AuthMiddleWare,
  wrap(async (req, res) => {
    await svc.deleteLicencia(
      parseId(req.params.id_profile, "id_profile"),
      parseId(req.params.id_licencia, "id_licencia"),
    );
    res.json({ message: "licencia deleted successfully" });
  }),
);

module.exports = router;
