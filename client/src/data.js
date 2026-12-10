// export const TODAY = new Date(2026, 9, 30); // fecha del diseño (30 oct 2026)
export const TODAY = new Date();

export const TYPES = {
  birthday: {
    label: "Cumpleaños",
    color: "#a73253",
    backgroundColor: "#fdeaf0",
  },
  ci: {
    label: "Vencimiento de CI",
    color: "#846400",
    backgroundColor: "#fff4c2",
  },
  anniv: {
    label: "Aniversario de ingreso a la empresa",
    color: "#4A1570",
    backgroundColor: "#EEE8F2",
  },
  license: {
    label: "Vencimiento de licencia de conducir",
    color: "#f97316",
    backgroundColor: "#ffedd9",
  },
  commit: {
    label: "Vencimiento de compromiso",
    color: "#5F6164",
    backgroundColor: "#e9e9e9",
  },
  contract: {
    label: "Vencimiento de contrato",
    color: "#355FAE",
    backgroundColor: "#eaf1ff",
  },
};

// Creates an event object.
const createEvent = (date, name, type, corporateEmail) => ({
  date,
  name,
  type,
  corpemail: corporateEmail,
});

export const EVENTS = [
  createEvent("2026-10-04", "Diego Solano", "birthday", "diegosolano@upb.edu"),
  createEvent(
    "2026-10-08",
    "María Gutierrez",
    "ci",
    "mariagutierrez@proeza.com",
  ),
  createEvent(
    "2026-10-12",
    "María Salinas",
    "anniv",
    "mariasalinas@proeza.com",
  ),
  createEvent(
    "2026-10-17",
    "Sergio Ramos",
    "contract",
    "sergioramos@proeza.com",
  ),
  createEvent("2026-10-22", "Diego Solano", "birthday", "diegosolano@upb.edu"),
  createEvent(
    "2026-10-26",
    "Ricardo Salinas",
    "anniv",
    "ricardosalinas@proeza.com",
  ),
  createEvent(
    "2026-10-26",
    "Yery Gallardo",
    "anniv",
    "yerygallardo@proeza.com",
  ),
  createEvent("2026-10-30", "Diego Solano", "commit", "diegosolano@upb.edu"),
  createEvent(
    "2026-10-31",
    "Sergio Ramos",
    "contract",
    "sergioramos@proeza.com",
  ),
  createEvent(
    "2026-10-31",
    "Yery Gallardo",
    "birthday",
    "yerygallardo@proeza.com",
  ),
  createEvent(
    "2026-10-31",
    "María Gutierrez",
    "license",
    "mariagutierrez@proeza.com",
  ),
  createEvent("2026-10-31", "Diego Solano", "commit", "diegosolano@upb.edu"),
  createEvent(
    "2026-11-01",
    "Ricardo Salinas",
    "anniv",
    "ricardosalinas@proeza.com",
  ),
];

const createOptions = (...options) => options;

//these steps will be shown in the html returned by componnets

export const STEPS = [
  {
    step_name: "datos_personales",
    title: "Datos personales",
    subtitle: "Identificación y contacto",
    icon: "people",
    description: "Información de identificación, contacto y emergencia.",

    fields: [
      {
        name: "nombre_completo",
        label: "Nombre completo",
        required: true,
        type: "text",
        placeholder: "Ej. Camila Martínez",
      },
      {
        name: "fecha_nacimiento",
        label: "Fecha de nacimiento",
        required: true,
        type: "date",
      },
      {
        name: "sexo",
        label: "Sexo",
        required: true,
        type: "select",
        options: createOptions("Seleccionar", "Femenino", "Masculino"),
      },
      {
        name: "celular_personal",
        label: "Número de celular personal",
        required: false,
        type: "text",
        placeholder: "+591",
      },
      {
        name: "correo_personal",
        label: "Correo electrónico personal",
        required: false,
        type: "email",
        placeholder: "nombre@correo.com",
      },
      {
        name: "direccion_domicilio",
        label: "Dirección del domicilio",
        required: true,
        type: "text",
        placeholder: "Calle, número, zona",
      },
      {
        name: "numero_ci",
        label: "Número de cédula de identidad",
        required: true,
        type: "text",
        placeholder: "Ej. 7845120 CB",
      },
      {
        name: "fecha_vencimiento_ci",
        label: "Vencimiento de la cédula",
        required: true,
        type: "date",
      },
      {
        name: "nombre_contacto_emergencia",
        label: "Nombre del contacto de emergencia",
        required: true,
        type: "text",
        placeholder: "Nombre completo",
      },
      {
        name: "celular_contacto_emergencia",
        label: "Celular del contacto de emergencia",
        required: true,
        type: "text",
        placeholder: "+591",
      },
    ],

    list: {
      name: "licencias_conducir",
      title: "Licencia de conducir",
      description: "Puede registrar más de una licencia.",
      addButtonLabel: "Añadir otra licencia",

      columns: [
        {
          name: "tipo_licencia",
          label: "Tipo de licencia",
          type: "text",
          placeholder: "Ej. Categoría B",
        },
        {
          name: "numero_licencia",
          label: "Número de licencia",
          type: "text",
          placeholder: "Número",
        },
        {
          name: "fecha_vencimiento",
          label: "Fecha de vencimiento",
          type: "date",
        },
      ],
    },
  },

  {
    step_name: "datos_laborales",
    title: "Datos laborales",
    subtitle: "Información contractual",
    icon: "briefcase",
    description: "Datos del puesto, contrato y situación laboral.",

    fields: [
      {
        name: "cargo",
        label: "Cargo",
        required: true,
        type: "text",
        placeholder: "Ej. Analista de créditos",
      },
      {
        name: "area",
        label: "Área a la que pertenece",
        required: true,
        type: "select",
        options: createOptions(
          "Seleccionar área",
          "Administración",
          "Comercial",
          "Finanzas",
          "Legal",
          "Riesgo",
          "Talento Humano",
        ),
      },
      {
        name: "jefe_inmediato",
        label: "Jefe inmediato",
        required: true,
        type: "text",
        placeholder: "Nombre completo",
      },
      {
        name: "oficina_o_agencia",
        label: "Oficina o agencia",
        required: true,
        type: "select",
        options: createOptions(
          "Seleccionar oficina",
          "Corporativa",
          "16 de Julio",
          "Norte",
          "Piraí",
          "Punata",
          "Río Seco",
          "Siglo XX",
          "Tiquipaya",
          "otro",
        ),
      },
      {
        name: "modalidad",
        label: "Modalidad de trabajo o contratación",
        required: true,
        type: "select",
        options: createOptions(
          "Seleccionar modalidad",
          "Consultoría",
          "Pasantía",
          "Contrato Plazo Fijo",
          "Contrato Indefinido",
        ),
      },
      {
        name: "fecha_ingreso",
        label: "Fecha de ingreso a la empresa",
        required: true,
        type: "date",
      },
      {
        name: "fecha_firma_de_contrato",
        label: "Fecha de firma del contrato",
        required: true,
        type: "date",
      },
      {
        name: "tipo_de_contrato",
        label: "Tipo de contrato",
        required: true,
        type: "text",
        // options: createOptions(
        //   "Seleccionar tipo",
        //   "Indefinido",
        //   "Plazo fijo",
        //   "Consultoría",
        // ),
      },
      {
        name: "fecha_inicio_de_contrato",
        label: "Fecha de inicio de contrato",
        required: true,
        type: "date",
      },
      {
        name: "fecha_conclusion_o_vencimiento",
        label: "Fecha de conclusión o vencimiento",
        required: true,
        type: "date",
      },
      {
        name: "estado_laboral",
        label: "Estado laboral",
        required: true,
        type: "select",
        options: createOptions(
          "Seleccionar estado",
          "Activo",
          "Retirado",
          "otro",
        ),
      },
      {
        name: "fecha_retiro",
        label: "Fecha de retiro, si corresponde",
        required: false,
        type: "date",
      },
      {
        name: "motivo_retiro",
        label: "Motivo de retiro",
        required: "optional-marked",
        type: "text",
        placeholder: "Detalle opcional",
      },
      {
        name: "celular_corporativo",
        label: "Celular corporativo",
        required: true,
        type: "text",
        placeholder: "+591",
      },
      {
        name: "correo_corporativo",
        label: "Correo corporativo",
        required: true,
        type: "email",
        placeholder: "nombre@proeza.com",
      },
    ],
  },

  {
    step_name: "datos_seguridad_social",
    title: "Seguridad social",
    subtitle: "Obligaciones y documentos",
    icon: "check-lg",
    description: "Información de seguridad social, licencias y compromisos.",

    fields: [
      {
        name: "numero_cua_nua",
        label: "Número CUA/NUA",
        required: true,
        type: "text",
        placeholder: "Número de registro",
      },
      {
        name: "numero_seguro_salud",
        label: "Número de seguro de salud",
        required: true,
        type: "text",
        placeholder: "Número de afiliación",
      },
      {
        name: "condicion_rc_iva",
        label: "Registro o condición respecto al RC-IVA",
        required: true,
        type: "select",
        options: createOptions(
          "Seleccionar condición",
          "Registrado",
          "Dependiente",
          "Sin registro",
        ),
      },
    ],

    list: {
      name: "compromisos",
      title: "Compromisos",
      description:
        "Registra uno o varios compromisos y sus fechas de expiración.",
      addButtonLabel: "Añadir compromiso",

      columns: [
        {
          name: "Descripcion",
          label: "Compromiso",
          type: "text",
          placeholder: "Describe el compromiso",
        },
        {
          name: "Fecha_Vencimiento_Compromiso",
          label: "Fecha de expiración",
          type: "date",
        },
      ],
    },
  },
];

//these steps are for data validation and for updating fields, which are gotten from the data that is received from the backend
export const STEP_SECTIONS = [
  "datos_personales",
  "datos_laborales",
  "datos_seguridad_social",
];

export const blank = () => ({
  nombre: "",
  nacimiento: "",
  sexo: "",
  celPersonal: "",
  correoPersonal: "",
  direccion: "",
  ci: "",
  ciVence: "",
  emergNombre: "",
  emergCel: "",
  licencias: [{ tipo: "", num: "", vence: "" }],
  cargo: "",
  area: "",
  jefe: "",
  oficina: "",
  modalidad: "",
  ingreso: "",
  firma: "",
  tipoContrato: "",
  inicio: "",
  fin: "",
  estado: "Activo",
  retiro: "",
  motivo: "",
  celCorp: "",
  correoCorp: "",
  cua: "",
  seguro: "",
  rciva: "",
  compromisos: [{ desc: "", vence: "" }],
});

const p = (
  id,
  nombre,
  correoCorp,
  cargo,
  area,
  oficina,
  celCorp,
  extra = {},
) => ({
  ...blank(),
  id,
  nombre,
  correoCorp,
  cargo,
  area,
  oficina,
  celCorp,
  history: [],
  ...extra,
});

export const SEED = [
  p(
    1,
    "Mariana Vargas",
    "mariana.vargas@proeza.com",
    "Analista de créditos",
    "Operaciones",
    "Cochabamba",
    "+591 707 21840",
    {
      history: [
        {
          date: "2026-11-03",
          time: "14:23",
          label: "Cargo",
          from: "Empleado",
          to: "Sub gerente",
        },
        {
          date: "2026-11-03",
          time: "10:00",
          label: "Fecha de vencimiento de licencia de conducir",
          from: "10/12/27",
          to: "01/03/29",
        },
        {
          date: "2026-11-03",
          time: "9:10",
          label: "Cargo",
          from: "Colaborador",
          to: "Empleado",
        },
        {
          date: "2026-10-20",
          time: "13:20",
          label: "Fecha de vencimiento de licencia de conducir",
          from: "10/12/27",
          to: "01/03/29",
        },
      ],
    },
  ),
  p(
    2,
    "Diego Fernández",
    "diego.fernandez@proeza.com",
    "Ejecutivo comercial",
    "Comercial",
    "Santa Cruz",
    "+591 690 44312",
  ),
  p(
    3,
    "Valeria Rojas",
    "valeria.rojas@proeza.com",
    "Jefa de agencia",
    "Administración",
    "La Paz",
    "+591 720 19405",
  ),
  p(
    4,
    "Joaquín Méndez",
    "joaquin.mendez@proeza.com",
    "Asesor financiero",
    "Créditos",
    "Cochabamba",
    "+591 774 03851",
  ),
];
