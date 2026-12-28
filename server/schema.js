/**
 * Whitelist of API fields per section.
 *  - key      : name used in the JSON (snake_case, lowercase)
 *  - column   : DB column (only when it differs from the key, case-insensitive in MySQL)
 *  - required : mandatory on creation
 *  - type     : 'date' -> YYYY-MM-DD
 *  - enum     : allowed values
 *  - max      : max length (matches the VARCHAR size in the SQL)
 */

const Tables = {
  personales: "datos_personales",
  histPersonales: "historial_datos_personales",
  licencias: "licencias_conducir",
  histLicencias: "historial_licencias_conducir",
  laborales: "datos_laborales",
  histLaborales: "historial_datos_laborales",
  seguridad: "datos_seguridad_social",
  histSeguridad: "historial_datos_seguridad_social",
  compromisos: "compromisos",
  histCompromisos: "historial_compromisos",
};

const personales = {
  table: Tables.personales,
  fields: {
    nombre_completo: { required: true, max: 150 },
    fecha_nacimiento: { required: true, type: "date" },
    sexo: { required: true, enum: ["masculino", "femenino"] },
    celular_personal: { required: true, max: 20 },
    correo_personal: { max: 150 },
    direccion_domicilio: { required: true, max: 255 },
    ci: { required: true, max: 30 },
    vencimiento_ci: { required: true, type: "date" },
    contacto_emergencia: { max: 20 },
    nombre_contacto_emergencia: { max: 150 },
  },
};

const laborales = {
  table: Tables.laborales,
  fields: {
    cargo: { required: true, max: 100 },
    area: { required: true, max: 100 },
    jefe_inmediato: { max: 150 },
    sucursal: { max: 100 },
    contratacion: { required: true, max: 100 },
    fecha_ingreso: { type: "date" },
    fecha_firma_contrato: { required: true, type: "date" },
    tipo_de_contrato: { required: true, max: 100 },
    fecha_inicio_contrato: { required: true, type: "date" },
    fecha_conclusion_o_vencimiento_contrato: { required: true, type: "date" },
    estado_laboral: { required: true, max: 255 },
    fecha_retiro: { type: "date" },
    motivo_retiro: { max: 65535 },
    telefono_corporativo: { max: 20 },
    correo_corporativo: { max: 150 },
  },
};

const seguridad = {
  table: Tables.seguridad,
  fields: {
    numero_cua_o_nua: { max: 50 },
    numero_seguro_de_salud: { max: 50 },
    registro_rc_iva: { max: 50 },
  },
};

const licencia = {
  table: Tables.licencias,
  fields: {
    // id: { max: 10 },
    tipo_licencia: { required: true, max: 50 },
    numero_licencia: { required: true, max: 50 },
    fecha_venc_licencia: { required: true, type: "date" },
  },
};

const compromiso = {
  table: Tables.compromisos,
  fields: {
    // id: { max: 10 },
    descripcion: { required: true, max: 65535 },
    fecha_vencimiento: { type: "date" },
  },
};

module.exports = {
  Tables,
  personales,
  laborales,
  seguridad,
  licencia,
  compromiso,
};
