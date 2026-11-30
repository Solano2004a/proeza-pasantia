const { pool, withTransaction } = require("./db");
const { HttpError } = require("./handlers");
const { SECTIONS } = require("./sections");

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function parseId(raw, name = "id") {
  //regexp.test
  if (!/^\d+$/.test(String(raw))) {
    throw new HttpError(400, `${name} must be a positive integer`);
  }
  return Number(raw);
}

const isScalar = (v) => v === null || typeof v === "string";

// null/undefined -> '' (Historial_De_Cambios columns are NOT NULL)
const norm = (v) => (v === null || v === undefined ? "" : String(v));

const q = (identifier) => `\`${identifier}\``;

/** Validates an object against a section's whitelist / required columns. */
function validateSectionData(cfg, data, label) {
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    throw new HttpError(400, `${label} must be an object`);
  }
  const unknown = Object.keys(data).filter((k) => !cfg.fields.includes(k));
  if (unknown.length) {
    throw new HttpError(
      400,
      `Unknown field(s) in ${label}: ${unknown.join(", ")}`,
    );
  }
  for (const [k, v] of Object.entries(data)) {
    if (!isScalar(v))
      throw new HttpError(
        400,
        `${label}.${k} must be a string, number or null`,
      );
  }
  // const sample = c
  const missing = cfg.required.filter(
    (k) => data[k] === undefined || data[k] === null || data[k] === "",
  );
  if (missing.length) {
    throw new HttpError(
      400,
      `Missing required field(s) in ${label}: ${missing.join(", ")}`,
    );
  }
  return data;
}

async function insertRow(conn, cfg, profileId, data) {
  const cols = [cfg.owner, ...Object.keys(data)];
  const vals = [profileId, ...Object.values(data)];
  const sql =
    `INSERT INTO ${q(cfg.table)} (${cols.map(q).join(", ")}) ` +
    `VALUES (${cols.map(() => "?").join(", ")})`;
  await conn.execute(sql, vals);
}

/**
 * Loads full profiles (all sections) for the given ids.
 * Runs one query per table (not one per profile), then assembles the JSON.
 */
async function loadProfiles(ids) {
  if (!ids.length) return [];

  const [perfiles] = await pool.query(
    "SELECT id_perfil, fecha_creacion FROM perfiles WHERE id_perfil IN (?) ORDER BY id_perfil",
    [ids],
  );

  const names = Object.keys(SECTIONS);
  const fetched = await Promise.all(
    names.map((n) =>
      pool.query(
        `SELECT * FROM ${q(SECTIONS[n].table)} WHERE ${q(SECTIONS[n].owner)} IN (?)`,
        [ids],
      ),
    ),
  );
  // console.log(fetched);

  // Group rows of each section by profile id
  const grouped = {};
  names.forEach((name, i) => {
    const cfg = SECTIONS[name];
    const map = new Map();
    for (const row of fetched[i][0]) {
      const key = row[cfg.owner];
      if (cfg.multiple) {
        if (!map.has(key)) map.set(key, []);
        map.get(key).push(row);
      } else {
        map.set(key, row);
      }
    }
    grouped[name] = map;
  });

  return perfiles.map((p) => {
    const profile = {
      id_perfil: p.id_perfil,
      fecha_creacion: p.fecha_creacion,
    };
    for (const name of names) {
      profile[name] =
        grouped[name].get(p.id_perfil) ?? (SECTIONS[name].multiple ? [] : null);
    }
    return profile;
  });
}

/* ------------------------------------------------------------------ */
/* POST /api/profiles                                                  */
/* ------------------------------------------------------------------ */
async function createProfile(req, res) {
  const body = req.body || {};

  if (body.datos_personales === undefined) {
    throw new HttpError(400, "datos_personales is required");
  }
  const personales = validateSectionData(
    SECTIONS.datos_personales,
    body.datos_personales,
    "datos_personales",
  );

  // Validate everything BEFORE opening the transaction
  const extras = []; // [{ cfg, data }]

  for (const name of ["datos_laborales", "datos_seguridad_social"]) {
    if (body[name] !== undefined) {
      extras.push({
        cfg: SECTIONS[name],
        data: validateSectionData(SECTIONS[name], body[name], name),
      });
    }
  }
  for (const name of ["licencias_conducir", "compromisos"]) {
    if (body[name] !== undefined) {
      if (!Array.isArray(body[name]))
        throw new HttpError(400, `${name} must be an array`);
      body[name].forEach((item, i) => {
        extras.push({
          cfg: SECTIONS[name],
          data: validateSectionData(SECTIONS[name], item, `${name}[${i}]`),
        });
      });
    }
  }

  const id = await withTransaction(async (conn) => {
    //Perfiles has autoincrement PK and default values
    const [result] = await conn.execute("INSERT INTO Perfiles () VALUES ()");
    const profileId = result.insertId;

    // Datos_Personales.id is both PK and FK -> same value as id_perfil
    await insertRow(conn, SECTIONS.datos_personales, profileId, personales);
    for (const { cfg, data } of extras) {
      await insertRow(conn, cfg, profileId, data);
    }
    return profileId;
  });

  const [profile] = await loadProfiles([id]);
  res.status(201).location(`/api/profiles/${id}`).json(profile);
}

/* ------------------------------------------------------------------ */
/* GET /api/profiles?page=1 with limit of 20 per page                  */
/* ------------------------------------------------------------------ */
async function getAllProfiles(req, res) {
  const limit = 20;
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const offset = (page - 1) * limit;
  // const offset = 2;

  const [[{ total }]] = await pool.query(
    "SELECT COUNT(*) AS total FROM Perfiles",
  );
  const [rows] = await pool.query(
    "SELECT id_perfil FROM Perfiles ORDER BY id_perfil LIMIT ? OFFSET ?",
    [limit, offset],
  );
  const data = await loadProfiles(rows.map((r) => r.id_perfil));

  res.json({ page, limit, total, data });
}

/* ------------------------------------------------------------------ */
/* GET /api/profiles/:id                                               */
/* ------------------------------------------------------------------ */
async function getProfileById(req, res) {
  const id = parseId(req.params.id);
  const [profile] = await loadProfiles([id]);
  if (!profile) throw new HttpError(404, `Profile with id ${id} not found`);
  res.json(profile);
}

/* ------------------------------------------------------------------ */
/* DELETE /api/profiles/:id                                            */
/* ------------------------------------------------------------------ */
async function deleteProfile(req, res) {
  const id = parseId(req.params.id);
  //ON DELETE CASCADE is setted up
  // ON DELETE CASCADE removes every related row (including its history)
  const [result] = await pool.execute(
    "DELETE FROM Perfiles WHERE id_perfil = ?",
    [id],
  );
  // console.log(result);
  if (result.affectedRows === 0)
    throw new HttpError(404, `Profile ${id} not found`);
  res.json({ message: `Profile ${id} deleted` });
}

/* ------------------------------------------------------------------------------------------------------ */
/* PATCH /api/profiles/:id   body: { section, field, value, record_id? (the id from the multiple table) } */
/* ----------------------------------------------------------------------------------------------------- */

//It only updates one value at the time
/* ---------------------------------------------------------------------------------------------------*/
async function updateProfileField(req, res) {
  const id = parseId(req.params.id);
  const { section, field, value, record_id: rawRecordId } = req.body ?? {};
  // Object.prototype.specie;
  const cfg = Object.prototype.hasOwnProperty.call(SECTIONS, section)
    ? SECTIONS[section]
    : null;
  if (!cfg) {
    throw new HttpError(
      400,
      `Invalid "section". Use one of: ${Object.keys(SECTIONS).join(", ")}`,
    );
  }
  if (!cfg.fields.includes(field)) {
    throw new HttpError(
      400,
      `Invalid "field" for ${section}. Allowed: ${cfg.fields.join(", ")}`,
    );
  }
  if (!("value" in req.body))
    throw new HttpError(400, '"value" is required (use null to clear a field)');
  if (!isScalar(value))
    throw new HttpError(400, '"value" must be a string or null');
  if (cfg.required.includes(field) && (value === null || value === "")) {
    throw new HttpError(400, `${field} cannot be empty`);
  }

  // One-to-many sections need to know WHICH row to edit
  let recordId = null;
  if (cfg.multiple) {
    if (rawRecordId === undefined) {
      throw new HttpError(
        400,
        `"record_id" (${cfg.pk}) is required for section ${section}`,
      );
    }
    recordId = parseId(rawRecordId, "record_id");
  }

  const change = await withTransaction(async (conn) => {
    // Lock the profile row so concurrent updates are serialized
    const [profiles] = await conn.execute(
      "SELECT id_perfil FROM Perfiles WHERE id_perfil = ? FOR UPDATE",
      [id],
    );
    if (profiles.length === 0)
      throw new HttpError(404, `Profile ${id} not found`);

    const where = cfg.multiple
      ? `${q(cfg.pk)} = ? AND ${q(cfg.owner)} = ?`
      : `${q(cfg.owner)} = ?`;
    const whereParams = cfg.multiple ? [recordId, id] : [id];

    const [rows] = await conn.execute(
      `SELECT ${q(field)} AS current_value FROM ${q(cfg.table)} WHERE ${where} FOR UPDATE`,
      whereParams,
    );
    const exists = rows.length == 1;

    if (!exists && !cfg.autoCreate) {
      throw new HttpError(
        404,
        cfg.multiple
          ? `${section} with record ${recordId} not found for profile ${id}, or there is a duplicated row`
          : `Profile ${id} has no ${section} record or there are duplicated`,
      );
    }

    const oldValue = exists ? rows[0].current_value : null;

    if (norm(oldValue) === norm(value)) {
      return null; // nothing changed -> no history entry
    }

    if (exists) {
      await conn.execute(
        `UPDATE ${q(cfg.table)} SET ${q(field)} = ? WHERE ${where}`,
        [value, ...whereParams],
      );
    } else if (rows.length == 0) {
      // First data for this section (only for the multiple tables: compromisos & licencias)
      await conn.execute(
        `INSERT INTO ${q(cfg.table)} (${q(cfg.owner)}, ${q(field)}) VALUES (?, ?)`,
        [id, value],
      );
    } else {
      throw new HttpError(
        500,
        "Cannot update field, it is possible that ids were duplicated in the database",
      );
    }

    //after updating current profile -> add historial de cambios
    const campo = cfg.multiple
      ? `${cfg.table}[${recordId}].${field}`
      : `${cfg.table}.${field}`;
    const entry = {
      campo: campo.slice(0, 150),
      valor_anterior: norm(oldValue).slice(0, 200), // column is VARCHAR(200)
      valor_posterior: norm(value).slice(0, 200),
    };

    await conn.execute(
      `INSERT INTO Historial_De_Cambios (id_perfil, campo, valor_anterior, valor_posterior)
       VALUES (?, ?, ?, ?)`,
      [id, entry.campo, entry.valor_anterior, entry.valor_posterior],
    );
    return entry;
  });

  const [profile] = await loadProfiles([id]);
  res.json({
    message: change
      ? "Field updated"
      : "No changes: the new value is equal to the current one",
    change,
    profile,
  });
}

/* ------------------------------------------------------------------ */
/* GET /api/profiles/:id/history                                      */
/* ------------------------------------------------------------------ */
async function getProfileHistory(req, res) {
  const id = parseId(req.params.id);
  const [exists] = await pool.execute(
    "SELECT 1 FROM Perfiles WHERE id_perfil = ?",
    [id],
  );
  if (exists.length === 0) throw new HttpError(404, `Profile ${id} not found`);

  const [rows] = await pool.execute(
    `SELECT id_historial, campo, valor_anterior, valor_posterior, fecha_modificacion
     FROM Historial_De_Cambios WHERE id_perfil = ?
     ORDER BY fecha_modificacion DESC, id_historial DESC`,
    [id],
  );
  res.json(rows);
}

module.exports = {
  createProfile,
  getAllProfiles,
  getProfileById,
  deleteProfile,
  updateProfileField,
  getProfileHistory,
};
