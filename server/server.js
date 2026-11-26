require("dotenv").config();
const express = require("express");
const mysql = require("mysql2/promise");

const app = express();
app.use(express.json());

// ---------------------------------------------------------------------
// Conexión a MySQL (pool). dateStrings => las fechas DATE llegan como 'YYYY-MM-DD'
// ---------------------------------------------------------------------

const db = mysql.createConnection({
  host: "localhost",
  port: 3306,
  user: "root",
  password: "Proeza@77917169",
  database: "proeza",
});

// ---------------------------------------------------------------------
// Definición de las secciones del perfil (tabla + columnas permitidas)
// ---------------------------------------------------------------------
const SECCIONES = {
  datos_personales: {
    tabla: "datos_personales",
    columnas: [
      "nombre_completo",
      "fecha_nacimiento",
      "sexo",
      "celular_personal",
      "correo_personal",
      "direccion_domicilio",
      "numero_cedula",
      "fecha_vencimiento_cedula",
      "tipos_licencia",
      "numero_licencia",
      "fecha_vencimiento_licencia",
      "nombre_contacto_emergencia",
      "celular_contacto_emergencia",
    ],
  },
  datos_laborales: {
    tabla: "datos_laborales",
    columnas: [
      "cargo",
      "area",
      "jefe_inmediato",
      "oficina_agencia",
      "modalidad_trabajo",
      "fecha_ingreso",
      "fecha_firma_contrato",
      "tipo_contrato",
      "fecha_inicio_contrato",
      "fecha_conclusion_contrato",
      "estado_laboral",
      "fecha_retiro",
      "motivo_retiro",
      "celular_corporativo",
      "correo_corporativo",
    ],
  },
  datos_seguridad_social: {
    tabla: "datos_seguridad_social",
    columnas: [
      "numero_cua_nua",
      "numero_seguro_salud",
      "condicion_rc_iva",
      "compromisos",
    ],
  },
};

const COLUMNAS_FECHA = new Set([
  "fecha_nacimiento",
  "fecha_vencimiento_cedula",
  "fecha_vencimiento_licencia",
  "fecha_ingreso",
  "fecha_firma_contrato",
  "fecha_inicio_contrato",
  "fecha_conclusion_contrato",
  "fecha_retiro",
]);
const COLUMNAS_JSON = new Set(["tipos_licencia", "compromisos"]);

// ---------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

class HttpError extends Error {
  constructor(status, message, detalles) {
    super(message);
    this.status = status;
    this.detalles = detalles;
  }
}

function validarId(valor) {
  const id = Number(valor);
  if (!Number.isInteger(id) || id <= 0)
    throw new HttpError(400, "El id del perfil no es válido");
  return id;
}

// Normaliza un valor para poder compararlo (viejo vs. nuevo) y guardarlo
function normalizar(columna, valor) {
  if (valor === undefined) return undefined;
  if (valor === null || valor === "") return null;

  if (COLUMNAS_FECHA.has(columna)) return String(valor).slice(0, 10);

  if (columna === "tipos_licencia") {
    return (Array.isArray(valor) ? valor : [valor]).map(String);
  }
  if (columna === "compromisos") {
    if (!Array.isArray(valor))
      throw new HttpError(400, "compromisos debe ser un arreglo");
    // Orden fijo de llaves para que MySQL (que reordena llaves JSON) no genere falsos cambios
    return valor.map((c) => ({
      compromiso: String(c.compromiso ?? ""),
      fecha: c.fecha ? String(c.fecha).slice(0, 10) : null,
    }));
  }
  return valor;
}

// Valor listo para enviar a MySQL
const aBD = (columna, valor) =>
  valor === null || valor === undefined
    ? null
    : COLUMNAS_JSON.has(columna)
      ? JSON.stringify(valor)
      : valor;

// Valor como VARCHAR para el historial de cambios
const aTexto = (valor) =>
  valor === null || valor === undefined
    ? null
    : typeof valor === "object"
      ? JSON.stringify(valor)
      : String(valor);

// Toma solo las columnas permitidas de una sección del body
function extraerDatos(seccion, entrada) {
  const datos = {};
  if (!entrada || typeof entrada !== "object") return datos;
  for (const col of SECCIONES[seccion].columnas) {
    if (col in entrada) datos[col] = normalizar(col, entrada[col]);
  }
  return datos;
}

async function insertar(conn, tabla, datos) {
  const cols = Object.keys(datos);
  const sql = `INSERT INTO ${tabla} (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`;
  const [r] = await conn.execute(
    sql,
    cols.map((c) => aBD(c, datos[c])),
  );
  return r;
}

const sinId = ({ id_perfil, ...resto }) => resto;

// Obtiene un perfil completo (3 tablas) o null si no existe
async function obtenerPerfil(id, ejecutor = pool) {
  const [[p], [l], [s]] = await Promise.all([
    ejecutor.execute("SELECT * FROM datos_personales WHERE id_perfil = ?", [
      id,
    ]),
    ejecutor.execute("SELECT * FROM datos_laborales WHERE id_perfil = ?", [id]),
    ejecutor.execute(
      "SELECT * FROM datos_seguridad_social WHERE id_perfil = ?",
      [id],
    ),
  ]);
  if (!p) return null;
  return {
    id_perfil: id,
    datos_personales: sinId(p),
    datos_laborales: l ? sinId(l) : null,
    datos_seguridad_social: s ? sinId(s) : null,
  };
}

// ---------------------------------------------------------------------
// POST /api/perfiles  -> crear perfil (3 tablas en una transacción)
// ---------------------------------------------------------------------
app.post(
  "/api/perfiles",
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    const personales = extraerDatos("datos_personales", body.datos_personales);
    const laborales = extraerDatos("datos_laborales", body.datos_laborales);
    const seguridad = extraerDatos(
      "datos_seguridad_social",
      body.datos_seguridad_social,
    );

    const faltantes = [];
    if (!personales.nombre_completo)
      faltantes.push("datos_personales.nombre_completo");
    if (!personales.numero_cedula)
      faltantes.push("datos_personales.numero_cedula");
    if (faltantes.length)
      throw new HttpError(400, "Faltan campos obligatorios", faltantes);

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      const { insertId } = await insertar(conn, "datos_personales", personales);
      await insertar(conn, "datos_laborales", {
        id_perfil: insertId,
        ...laborales,
      });
      await insertar(conn, "datos_seguridad_social", {
        id_perfil: insertId,
        ...seguridad,
      });

      await conn.commit();
      res.status(201).json(await obtenerPerfil(insertId));
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }),
);

// ---------------------------------------------------------------------
// GET /api/perfiles  -> todos los perfiles
// ---------------------------------------------------------------------
app.get(
  "/api/perfiles",
  asyncHandler(async (req, res) => {
    const [[personales], [laborales], [seguridad]] = await Promise.all([
      pool.execute("SELECT * FROM datos_personales ORDER BY id_perfil"),
      pool.execute("SELECT * FROM datos_laborales"),
      pool.execute("SELECT * FROM datos_seguridad_social"),
    ]);

    const mapLab = new Map(laborales.map((r) => [r.id_perfil, r]));
    const mapSeg = new Map(seguridad.map((r) => [r.id_perfil, r]));

    res.json(
      personales.map((p) => ({
        id_perfil: p.id_perfil,
        datos_personales: sinId(p),
        datos_laborales: mapLab.has(p.id_perfil)
          ? sinId(mapLab.get(p.id_perfil))
          : null,
        datos_seguridad_social: mapSeg.has(p.id_perfil)
          ? sinId(mapSeg.get(p.id_perfil))
          : null,
      })),
    );
  }),
);

// ---------------------------------------------------------------------
// GET /api/perfiles/:id  -> un perfil por id
// ---------------------------------------------------------------------
app.get(
  "/api/perfiles/:id",
  asyncHandler(async (req, res) => {
    const id = validarId(req.params.id);
    const perfil = await obtenerPerfil(id);
    if (!perfil) throw new HttpError(404, "Perfil no encontrado");
    res.json(perfil);
  }),
);

// ---------------------------------------------------------------------
// PUT /api/perfiles/:id  -> actualizar perfil y registrar cambios
// Acepta actualización parcial: solo se envían los campos a modificar.
// ---------------------------------------------------------------------
app.put(
  "/api/perfiles/:id",
  asyncHandler(async (req, res) => {
    const id = validarId(req.params.id);
    const body = req.body || {};

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      const [existe] = await conn.execute(
        "SELECT id_perfil FROM datos_personales WHERE id_perfil = ? FOR UPDATE",
        [id],
      );
      if (!existe.length) throw new HttpError(404, "Perfil no encontrado");

      const cambios = []; // { campo, valor_anterior, valor_posterior }

      for (const [seccion, { tabla }] of Object.entries(SECCIONES)) {
        const nuevos = extraerDatos(seccion, body[seccion]);
        if (!Object.keys(nuevos).length) continue;

        // Si la fila de la sección no existía, se crea vacía para poder comparar
        let [filas] = await conn.execute(
          `SELECT * FROM ${tabla} WHERE id_perfil = ? FOR UPDATE`,
          [id],
        );
        if (!filas.length) {
          await insertar(conn, tabla, { id_perfil: id });
          [filas] = await conn.execute(
            `SELECT * FROM ${tabla} WHERE id_perfil = ? FOR UPDATE`,
            [id],
          );
        }
        const actual = filas[0];

        const modificados = {};
        for (const [col, nuevo] of Object.entries(nuevos)) {
          const anterior = normalizar(col, actual[col]);
          if (aTexto(anterior) !== aTexto(nuevo)) {
            modificados[col] = nuevo;
            cambios.push({
              campo: col,
              valor_anterior: aTexto(anterior),
              valor_posterior: aTexto(nuevo),
            });
          }
        }

        const cols = Object.keys(modificados);
        if (cols.length) {
          const sql = `UPDATE ${tabla} SET ${cols.map((c) => `${c} = ?`).join(", ")} WHERE id_perfil = ?`;
          await conn.execute(sql, [
            ...cols.map((c) => aBD(c, modificados[c])),
            id,
          ]);
        }
      }

      // Registrar historial (una fila por campo modificado)
      for (const c of cambios) {
        await conn.execute(
          `INSERT INTO historial_cambios (id_perfil, campo, valor_anterior, valor_posterior, fecha_cambio)
         VALUES (?, ?, ?, ?, NOW())`,
          [id, c.campo, c.valor_anterior, c.valor_posterior],
        );
      }

      await conn.commit();
      res.json({
        perfil: await obtenerPerfil(id),
        cambios_registrados: cambios.length,
        cambios,
      });
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }),
);

// ---------------------------------------------------------------------
// DELETE /api/perfiles/:id  -> eliminar perfil (las tablas hijas caen en cascada)
// El historial de cambios se conserva.
// ---------------------------------------------------------------------
app.delete(
  "/api/perfiles/:id",
  asyncHandler(async (req, res) => {
    const id = validarId(req.params.id);
    const [r] = await pool.execute(
      "DELETE FROM datos_personales WHERE id_perfil = ?",
      [id],
    );
    if (r.affectedRows === 0) throw new HttpError(404, "Perfil no encontrado");
    res.json({ mensaje: "Perfil eliminado correctamente", id_perfil: id });
  }),
);

// ---------------------------------------------------------------------
// (Opcional) GET /api/perfiles/:id/historial -> consultar el historial
// ---------------------------------------------------------------------
app.get(
  "/api/perfiles/:id/historial",
  asyncHandler(async (req, res) => {
    const id = validarId(req.params.id);
    const [filas] = await pool.execute(
      "SELECT * FROM historial_cambios WHERE id_perfil = ? ORDER BY fecha_cambio DESC, id_cambio DESC",
      [id],
    );
    res.json(filas);
  }),
);

// ---------------------------------------------------------------------
// Manejo de errores
// ---------------------------------------------------------------------
app.use((req, res) => res.status(404).json({ error: "Ruta no encontrada" }));

app.use((err, req, res, next) => {
  // eslint-disable-line no-unused-vars
  if (err instanceof HttpError) {
    return res
      .status(err.status)
      .json({ error: err.message, detalles: err.detalles });
  }
  if (err.code === "ER_DUP_ENTRY") {
    return res
      .status(409)
      .json({ error: "Registro duplicado (por ejemplo, la cédula ya existe)" });
  }
  if (
    [
      "ER_TRUNCATED_WRONG_VALUE",
      "ER_DATA_TOO_LONG",
      "ER_BAD_NULL_ERROR",
      "ER_WRONG_VALUE",
      "ER_TRUNCATED_WRONG_VALUE_FOR_FIELD",
    ].includes(err.code)
  ) {
    return res.status(400).json({
      error: "Valor inválido en alguno de los campos",
      detalle: err.sqlMessage,
    });
  }
  console.error(err);
  res.status(500).json({ error: "Error interno del servidor" });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () =>
  console.log(`API de perfiles escuchando en http://localhost:${PORT}`),
);

// const express = require("express");
// const mysql = require("mysql2");
// const cors = require("cors");
// const path = require("path");
// const app = express();

// //middlewares
// app.use(express.static(path.join(__dirname, "public")));
// app.use(cors());
// app.use(express.json());

// const port = 5000;

// const db = mysql.createConnection({
//   host: "localhost",
//   user: "root",
//   password: "Proeza@77917169",
//   database: "proeza",
//   port: 3306,
// });

// app.get("/", (req, res, next) => {
//   res.status(200).json({ message: "Nothing to see here" });
// });

// app.get("/profiles", (req, res) => {
//   const sql = "SELECT * FROM info_personal INNER JOIN Datos_Laborales";
//   // res.status;
//   db.query(sql, (err, result) => {
//     if (err)
//       return res.json({
//         message: "something went wrong when trying to get all admins profile",
//         error: err,
//       });
//     return res.json(result);
//   });
// });

// app.post("/profiles", (req, res) => {
//   const sql =
//     "INSERT INTO administrator (`name`, `username`, `email`, `password`) VALUES (?,?,?,?)";
//   const VALUES = [
//     req.body.name,
//     req.body.username,
//     req.body.email,
//     req.body.password,
//   ];
//   db.query(sql, VALUES, (err, result) => {
//     if (err)
//       return res.json({
//         message: "something went wrong when trying to post the data",
//         error: err,
//       });
//     return res.json({ success: "profile added successfuly!" });
//   });
// });

// app.patch("/profiles/:id", (req, res) => {
//   const id = req.params.id;
//   const sql =
//     "UPDATE administrator SET `name`=?, `username`=?, `email`=?, `password`=? WHERE id=?";
//   const values = [
//     req.body.name,
//     req.body.username,
//     req.body.email,
//     req.body.password,
//     id,
//   ];
//   db.query(sql, values, (err, result) => {
//     if (err)
//       return res.json({ message: "Something unexpected has occured" + err });
//     return res.json({ success: "Student updated successfully" });
//   });
// });
// app.get("/profiles/:id", (req, res) => {
//   const id = req.params.id;
//   const sql =
//     "SELECT `name`, `username`, `email`, `password` FROM administrator WHERE `id` = ?";
//   db.query(sql, [id], (err, result) => {
//     if (err)
//       return res.json({
//         message: "something went wrong when trying to get admin profile",
//         error: err,
//       });
//     return res.json(result);
//   });
// });

// app.delete("/profiles/:id", (req, res) => {
//   const id = req.params.id;
//   const sql = "DELETE FROM administrator WHERE `id` = ?";
//   db.query(sql, [id], (err, result) => {
//     if (err)
//       return res.json({
//         message: "something went wrong when trying to delete admin profile",
//         error: err,
//       });
//     return res.json({ success: "admin-profile deleted successfuly" });
//   });
// });
// app.listen(port, () => {
//   console.log(`listening on port ${port}`);
// });
