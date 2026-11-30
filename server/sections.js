/**
 * Describes every table that belongs to a profile.
 *
 *  table     : real table name in MySQL
 *  owner     : column that points to Perfiles.id_perfil
 *  pk        : primary key of the row (only for one-to-many tables)
 *  multiple  : true  -> a profile can have many rows (array in the JSON)
 *              false -> a profile has at most one row (object in the JSON)
 *  autoCreate: for one-to-one tables, create the row on the first update
 *              if the profile does not have one yet
 *  required  : NOT NULL columns that must be sent on creation
 *  fields    : whitelist of columns. Column names are interpolated into SQL,
 *              so ONLY names listed here are ever allowed (prevents SQL injection).
 */
const SECTIONS = {
  datos_personales: {
    table: "Datos_Personales",
    owner: "id",
    multiple: false,
    autoCreate: false,
    required: [
      "nombre_completo",
      "fecha_nacimiento",
      "sexo",
      "celular_personal",
      "correo_personal",
      "direccion_domicilio",
      "numero_ci",
      "fecha_vencimiento_ci",
      "nombre_contacto_emergencia",
      "celular_contacto_emergencia",
    ],
    fields: [
      "nombre_completo",
      "fecha_nacimiento",
      "sexo",
      "celular_personal",
      "correo_personal",
      "direccion_domicilio",
      "numero_ci",
      "fecha_vencimiento_ci",
      "nombre_contacto_emergencia",
      "celular_contacto_emergencia",
    ],
  },

  datos_laborales: {
    table: "Datos_Laborales",
    owner: "id_perfil",
    multiple: false,
    autoCreate: true,
    required: [
      "cargo",
      "area",
      "jefe_inmediato",
      "oficina_o_agencia",
      "modalidad",
      "fecha_ingreso",
      "fecha_firma_de_contrato",
      "tipo_de_contrato",
      "fecha_inicio_de_contrato",
      "fecha_conclusion_o_vencimiento",
      "estado_laboral",
      "correo_corporativo",
    ],
    fields: [
      "cargo",
      "area",
      "jefe_inmediato",
      "oficina_o_agencia",
      "modalidad",
      "fecha_ingreso",
      "fecha_firma_de_contrato",
      "tipo_de_contrato",
      "fecha_inicio_de_contrato",
      "fecha_conclusion_o_vencimiento",
      "estado_laboral",
      "fecha_retiro",
      "motivo_retiro",
      "celular_corporativo",
      "correo_corporativo",
    ],
  },

  datos_seguridad_social: {
    table: "Datos_Seguridad_Social",
    owner: "id_perfil",
    multiple: false,
    autoCreate: true,
    required: ["numero_cua_nua", "numero_seguro_salud", "condicion_rc_iva"],
    fields: ["numero_cua_nua", "numero_seguro_salud", "condicion_rc_iva"],
  },

  licencias_conducir: {
    table: "Licencias_Conducir",
    owner: "id_perfil",
    pk: "id_licencia",
    multiple: true,
    autoCreate: false,
    required: ["tipo_licencia", "numero_licencia", "fecha_vencimiento"],
    fields: ["tipo_licencia", "numero_licencia", "fecha_vencimiento"],
  },

  compromisos: {
    table: "Compromisos",
    owner: "id_perfil",
    pk: "id_compromiso",
    multiple: true,
    autoCreate: false,
    required: ["Descripcion", "Fecha_Vencimiento_Compromiso"],
    fields: ["Descripcion", "Fecha_Vencimiento_Compromiso"],
  },
};

module.exports = { SECTIONS };
