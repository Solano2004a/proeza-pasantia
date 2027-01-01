const { pool, withTransaction } = require("../config/db");
const { HttpError } = require("../errors");
const Schema = require("../schema");
const { isPlainObject, validateSection } = require("../validate");

const { Tables } = Schema;

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function lower(row) {
  const out = {};
  for (const [k, v] of Object.entries(row)) {
    const lk = k.toLowerCase();
    out[lk] = v;
  }
  return out;
}

const colOf = (section, key) => section.fields[key].column || key;
const q = (name) => `\`${name}\``;
const norm = (v) => (v === null || v === undefined ? null : String(v));

async function insertRow(conn, section, values, extra = {}) {
  const cols = [];
  const vals = [];
  for (const [k, v] of Object.entries(values)) {
    cols.push(colOf(section, k));
    vals.push(v);
  }
  for (const [c, v] of Object.entries(extra)) {
    cols.push(c);
    vals.push(v);
  }
  const [res] = await conn.query(
    `INSERT INTO ${q(section.table)} (${cols.map(q).join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`,
    vals,
  );
  return res.insertId;
}

/** Ids of the 1-1-1 chain personales -> laborales -> seguridad social for a profile. */
async function requireContext(conn, profileId) {
  const [rows] = await conn.query(
    `SELECT p.id AS personal_id, l.id AS laboral_id, s.id AS seguridad_id
       FROM ${Tables.personales} p
       LEFT JOIN ${Tables.laborales} l ON l.id_Datos_Personales = p.id
       LEFT JOIN ${Tables.seguridad} s ON s.id_Datos_laborales = l.id
      WHERE p.id = ?`,
    [profileId],
  );
  if (!rows[0]) throw new HttpError(404, `Profile ${profileId} not found`);
  return rows[0];
}

/* ------------------------------------------------------------------ */
/* Reads                                                               */
/* ------------------------------------------------------------------ */

async function getProfile(db, id) {
  const [[p]] = await db.query(
    `SELECT * FROM ${Tables.personales} WHERE id = ?`,
    [id],
  );
  if (!p) return null;

  const [[l]] = await db.query(
    `SELECT * FROM ${Tables.laborales} WHERE id_datos_personales = ?`,
    [id],
  );
  let s = null;
  let compromisos = [];
  if (l) {
    [[s]] = await db.query(
      `SELECT * FROM ${Tables.seguridad} WHERE id_datos_laborales = ?`,
      [l.id],
    );
    if (s) {
      [compromisos] = await db.query(
        `SELECT * FROM ${Tables.compromisos} WHERE id_datos_seguridad_social = ? ORDER BY id`,
        [s.id],
      );
    }
  }
  const [licencias] = await db.query(
    `SELECT * FROM ${Tables.licencias} WHERE id_datos_personales = ? ORDER BY id`,
    [id],
  );

  return {
    datos_personales: p,
    datos_laborales: l ?? null,
    datos_seguridad_social: s ?? null,
    licencias_conducir: licencias,
    compromisos: compromisos,
  };
}

async function getAllProfiles(db) {
  const [personales] = await db.query(
    `SELECT * FROM ${Tables.personales} ORDER BY id`,
  );
  const [laborales] = await db.query(`SELECT * FROM ${Tables.laborales}`);
  const [seguridad] = await db.query(`SELECT * FROM ${Tables.seguridad}`);
  const [licencias] = await db.query(
    `SELECT * FROM ${Tables.licencias} ORDER BY id`,
  );
  const [compromisos] = await db.query(
    `SELECT * FROM ${Tables.compromisos} ORDER BY id`,
  );

  const group = (rows, fk) => {
    const map = new Map();
    for (const r of rows.map(lower)) {
      if (!map.has(r[fk])) map.set(r[fk], []);
      map.get(r[fk]).push(r);
    }
    return map;
  };

  const laboralByPersonal = group(laborales, "id_datos_personales");
  const seguridadByLaboral = group(seguridad, "id_datos_laborales");
  const licenciasByPersonal = group(licencias, "id_datos_personales");
  const compromisosBySeguridad = group(
    compromisos,
    "id_datos_seguridad_social",
  );

  return personales.map((p) => {
    const l = (laboralByPersonal.get(p.id) || [])[0];
    const s = l ? (seguridadByLaboral.get(l.id) || [])[0] : null;
    return {
      datos_personales: p,
      datos_laborales: l ?? null,
      datos_seguridad_social: s ?? null,
      licencias_conducir: licenciasByPersonal.get(p.id) || [],
      compromisos: s ? compromisosBySeguridad.get(s.id) || [] : [],
    };
  });
}

async function getHistory(profileId) {
  const ctx = await requireContext(pool, profileId);

  const changeLog = async (table, fkColumn, id) => {
    if (!id) return [];
    const [rows] = await pool.query(
      `SELECT campo, valor_anterior, valor_posterior, fecha_modificacion
         FROM ${table} WHERE ${fkColumn} = ? ORDER BY fecha_modificacion, id`,
      [id],
    );
    return rows;
  };

  const [licencias] = await pool.query(
    `SELECT tipo_licencia, numero_licencia,
            fecha_venc_licencia, accion, fecha_modificacion
       FROM ${Tables.histLicencias} WHERE id_datos_personales = ? ORDER BY fecha_modificacion, id`,
    [profileId],
  );

  let compromisos = [];
  if (ctx.seguridad_id) {
    [compromisos] = await pool.query(
      `SELECT descripcion, fecha_vencimiento,
              accion, fecha_modificacion
         FROM ${Tables.histCompromisos} WHERE id_datos_seguridad_social = ? ORDER BY fecha_modificacion, id`,
      [ctx.seguridad_id],
    );
  }

  return {
    historial_datos_personales: await changeLog(
      Tables.histPersonales,
      "id_datos_personales",
      ctx.personal_id,
    ),
    historial_datos_laborales: await changeLog(
      Tables.histLaborales,
      "id_datos_laborales",
      ctx.laboral_id,
    ),
    historial_datos_seguridad_social: await changeLog(
      Tables.histSeguridad,
      "id_datos_seguridad_social",
      ctx.seguridad_id,
    ),
    historial_licencias_conducir: licencias,
    historial_compromisos: compromisos,
  };
}

/* ------------------------------------------------------------------ */
/* POST /profiles                                                     */
/* ------------------------------------------------------------------ */

function validateList(section, list, label) {
  if (list === undefined || list === null) return { items: [], errors: [] };
  if (!Array.isArray(list))
    return { items: [], errors: [`${label} must be an array`] };
  const items = [];
  const errors = [];
  list.forEach((item, i) => {
    const r = validateSection(section, item, { label: `${label}[${i}]` });
    items.push(r.values);
    errors.push(...r.errors);
  });
  return { items, errors };
}

async function createProfile(body) {
  if (!isPlainObject(body))
    throw new HttpError(400, "Body must be a JSON object");

  const p = validateSection(Schema.personales, body.datos_personales, {
    label: "datos_personales",
  });
  const l = validateSection(Schema.laborales, body.datos_laborales, {
    label: "datos_laborales",
  });
  // The seguridad social row is always created: compromisos hang from it.
  const s =
    body.datos_seguridad_social == null
      ? { values: {}, errors: [] }
      : validateSection(Schema.seguridad, body.datos_seguridad_social, {
          label: "datos_seguridad_social",
        });
  const lic = validateList(
    Schema.licencia,
    body.licencias_conducir,
    "licencias_conducir",
  );
  const com = validateList(Schema.compromiso, body.compromisos, "compromisos");

  const errors = [
    ...p.errors,
    ...l.errors,
    ...s.errors,
    ...lic.errors,
    ...com.errors,
  ];
  if (errors.length) throw new HttpError(400, "Validation failed", errors);

  return withTransaction(async (conn) => {
    const personalId = await insertRow(conn, Schema.personales, p.values);
    const laboralId = await insertRow(conn, Schema.laborales, l.values, {
      id_Datos_Personales: personalId,
    });
    const seguridadId = await insertRow(conn, Schema.seguridad, s.values, {
      id_Datos_laborales: laboralId,
    });

    for (const item of lic.items) {
      await insertRow(conn, Schema.licencia, item, {
        id_Datos_Personales: personalId,
      });
    }
    for (const item of com.items) {
      await insertRow(conn, Schema.compromiso, item, {
        id_Datos_seguridad_social: seguridadId,
      });
    }
    return getProfile(conn, personalId);
  });
}

/* ------------------------------------------------------------------ */
/* PATCH /profiles/:id                                                 */
/* ------------------------------------------------------------------ */

/**
 * Updates only the fields that really changed and writes one history row per changed field.
 */
async function updateSection(
  conn,
  section,
  historyTable,
  historyFk,
  rowId,
  values,
) {
  if (!rowId || Object.keys(values).length === 0) return 0;

  const [[current]] = await conn.query(
    `SELECT * FROM ${q(section.table)} WHERE id = ? FOR UPDATE`,
    [rowId],
  );
  if (!current) return 0;
  const cur = lower(current);

  const changes = Object.entries(values).filter(
    ([k, v]) => norm(cur[k]) !== norm(v),
  );
  if (changes.length === 0) return 0;

  await conn.query(
    `UPDATE ${q(section.table)} SET ${changes.map(([k]) => `${q(colOf(section, k))} = ?`).join(", ")} WHERE id = ?`,
    [...changes.map(([, v]) => v), rowId],
  );

  for (const [k, v] of changes) {
    await conn.query(
      `INSERT INTO ${q(historyTable)} (campo, valor_anterior, valor_posterior, ${q(historyFk)}) VALUES (?, ?, ?, ?)`,
      [k, norm(cur[k]), norm(v), rowId],
    );
  }
  return changes.length;
}

async function patchProfile(profileId, body) {
  if (!isPlainObject(body))
    throw new HttpError(400, "Body must be a JSON object");

  const allowed = [
    "datos_personales",
    "datos_laborales",
    "datos_seguridad_social",
  ];
  const errors = Object.keys(body)
    .filter((k) => !allowed.includes(k))
    .map(
      (k) =>
        `${k} cannot be updated here (allowed: ${allowed.join(", ")}). Use the dedicated endpoints for licencias_conducir and compromisos`,
    );

  const parse = (key, section) =>
    body[key] == null
      ? null
      : validateSection(section, body[key], { label: key, partial: true });

  const p = parse("datos_personales", Schema.personales);
  const l = parse("datos_laborales", Schema.laborales);
  const s = parse("datos_seguridad_social", Schema.seguridad);
  for (const r of [p, l, s]) if (r) errors.push(...r.errors);
  if (errors.length) throw new HttpError(400, "Validation failed", errors);

  return withTransaction(async (conn) => {
    const ctx = await requireContext(conn, profileId);
    if (p)
      await updateSection(
        conn,
        Schema.personales,
        Tables.histPersonales,
        "id_datos_personales",
        ctx.personal_id,
        p.values,
      );
    if (l)
      await updateSection(
        conn,
        Schema.laborales,
        Tables.histLaborales,
        "id_datos_laborales",
        ctx.laboral_id,
        l.values,
      );
    if (s)
      await updateSection(
        conn,
        Schema.seguridad,
        Tables.histSeguridad,
        "id_datos_seguridad_social",
        ctx.seguridad_id,
        s.values,
      );
  });
}

/* ------------------------------------------------------------------ */
/* Compromisos                                                         */
/* ------------------------------------------------------------------ */

async function addCompromiso(profileId, body) {
  for (const compromiso of body) {
    const r = validateSection(Schema.compromiso, compromiso, {
      label: "compromiso",
    });
    if (r.errors.length)
      throw new HttpError(400, "Validation failed", r.errors);
    const v = { fecha_vencimiento: null, ...r.values };

    return withTransaction(async (conn) => {
      const ctx = await requireContext(conn, profileId);
      if (!ctx.seguridad_id)
        throw new HttpError(409, "Profile has no seguridad social record");

      const id = await insertRow(conn, Schema.compromiso, v, {
        id_Datos_seguridad_social: ctx.seguridad_id,
      });
      await conn.query(
        `INSERT INTO ${Tables.histCompromisos}
        (descripcion, fecha_vencimiento, accion, id_compromiso, id_datos_seguridad_social)
        VALUES (?, ?, 'agregar', ?, ?)`,
        [v.descripcion, v.fecha_vencimiento, id, ctx.seguridad_id],
      );
      return id;
    });
  }
}

async function deleteCompromiso(profileId, compromisoId) {
  return withTransaction(async (conn) => {
    const ctx = await requireContext(conn, profileId);
    const [[row]] = await conn.query(
      `SELECT * FROM ${Tables.compromisos} WHERE id = ? AND id_datos_seguridad_social <=> ? FOR UPDATE`,
      [compromisoId, ctx.seguridad_id],
    );
    if (!row)
      throw new HttpError(
        404,
        `Compromiso ${compromisoId} not found in profile ${profileId}`,
      );

    // History first; the FK id_compromiso is set to NULL automatically when the row is deleted.
    await conn.query(
      `INSERT INTO ${Tables.histCompromisos}
         (descripcion, fecha_vencimiento, accion, id_compromiso, id_datos_seguridad_social)
       VALUES (?, ?, 'eliminar', ?, ?)`,
      [row.descripcion, row.fecha_vencimiento, row.id, ctx.seguridad_id],
    );
    await conn.query(`DELETE FROM ${Tables.compromisos} WHERE id = ?`, [
      row.id,
    ]);
  });
}

/* ------------------------------------------------------------------ */
/* Licencias de conducir                                               */
/* ------------------------------------------------------------------ */

async function addLicencia(profileId, body) {
  for (const licencia of body) {
    const r = validateSection(Schema.licencia, licencia, { label: "licencia" });
    if (r.errors.length)
      throw new HttpError(400, "Validation failed", r.errors);
    const v = r.values;

    return withTransaction(async (conn) => {
      const ctx = await requireContext(conn, profileId);
      const id = await insertRow(conn, Schema.licencia, v, {
        id_Datos_Personales: ctx.personal_id,
      });
      await conn.query(
        `INSERT INTO ${Tables.histLicencias}
         (tipo_licencia, numero_licencia, fecha_venc_Licencia, accion, id_licencia, id_datos_personales)
         VALUES (?, ?, ?, 'agregar', ?, ?)`,
        [
          v.tipo_licencia,
          v.numero_licencia,
          v.fecha_venc_licencia,
          id,
          ctx.personal_id,
        ],
      );
      return id;
    });
  }
}

async function deleteLicencia(profileId, licenciaId) {
  return withTransaction(async (conn) => {
    const ctx = await requireContext(conn, profileId);
    const [[row]] = await conn.query(
      `SELECT * FROM ${Tables.licencias} WHERE id = ? AND id_datos_personales = ? FOR UPDATE`,
      [licenciaId, ctx.personal_id],
    );
    if (!row)
      throw new HttpError(
        404,
        `Licencia ${licenciaId} not found in profile ${profileId}`,
      );
    console.log(licenciaId);
    await conn.query(
      `INSERT INTO ${Tables.histLicencias}
         (tipo_licencia, numero_licencia, fecha_venc_licencia, accion, id_licencia, id_datos_personales)
       VALUES (?, ?, ?, 'eliminar', ?, ?)`,
      [
        row.tipo_licencia,
        row.numero_licencia,
        row.fecha_venc_licencia,
        licenciaId,
        ctx.personal_id,
      ],
    );
    await conn.query(`DELETE FROM ${Tables.licencias} WHERE id = ?`, [row.id]);
  });
}

/* ------------------------------------------------------------------ */
/* DELETE /profiles/:id                                                */
/* ------------------------------------------------------------------ */

async function deleteProfile(profileId) {
  // ON DELETE CASCADE removes laborales, seguridad social, licencias, compromisos and all history.
  const [res] = await pool.query(
    `DELETE FROM ${Tables.personales} WHERE id = ?`,
    [profileId],
  );
  if (res.affectedRows === 0)
    throw new HttpError(404, `Profile ${profileId} not found`);
}

module.exports = {
  getProfile,
  getAllProfiles,
  getHistory,
  createProfile,
  patchProfile,
  deleteProfile,
  addCompromiso,
  deleteCompromiso,
  addLicencia,
  deleteLicencia,
};
