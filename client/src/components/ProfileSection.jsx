// export const TODAY = new Date(2026, 9, 30); // fecha del diseño (30 oct 2026)
export const TODAY = new Date();
import { Plus, X } from "lucide-react";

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

// [clave, etiqueta, tipo | opciones, obligatorio, placeholder]
export const STEPS = [
  {
    key: "datos_personales",
    title: "Datos personales",
    sub: "Identificación y contacto",
    desc: "Información de identificación, contacto y emergencia.",
    fields: [
      [
        "nombre_completo",
        "Nombre completo",
        "text",
        true,
        "Ej. Camila Martínez",
      ],
      ["fecha_nacimiento", "Fecha de nacimiento", "date", true],
      ["sexo", "Sexo", ["masculino", "femenino"], true, "Seleccionar"],
      ["celular_personal", "Número de celular personal", "tel", true, "+591"],
      [
        "correo_personal",
        "Correo electrónico personal",
        "email",
        false,
        "nombre@correo.com",
      ],
      [
        "direccion_domicilio",
        "Dirección del domicilio",
        "text",
        true,
        "Calle, número, zona",
      ],
      ["ci", "Número de cédula de identidad", "text", true, "Ej. 7845120 CB"],
      ["vencimiento_ci", "Vencimiento de la cédula", "date", true],
      [
        "nombre_contacto_emergencia",
        "Nombre del contacto de emergencia",
        "text",
        false,
        "Nombre completo",
      ],
      [
        "contacto_emergencia",
        "Celular del contacto de emergencia",
        "tel",
        false,
        "+591",
      ],
    ],
  },
  {
    key: "datos_laborales",
    title: "Datos laborales",
    sub: "Información contractual",
    desc: "Datos del puesto, contrato y situación laboral.",
    fields: [
      ["cargo", "Cargo", "text", true, "Ej. Analista de créditos"],
      [
        "area",
        "Área a la que pertenece",
        [
          "Finanzas",
          "Legal",
          "Operaciones",
          "Comercial",
          "Administración",
          "Créditos",
        ],
        true,
        "Seleccionar área",
      ],
      ["jefe_inmediato", "Jefe inmediato", "email", true, "Correo corporativo"],
      [
        "sucursal",
        "Oficina o agencia",
        ["Oficina Central", "16 de julio", "Norte", "Corporativa", "Otro"],
        true,
        "Seleccionar oficina",
      ],
      [
        "contratacion",
        "Modalidad de trabajo o contratación",
        ["Presencial", "Remoto", "Híbrido"],
        true,
        "Seleccionar modalidad",
      ],
      ["fecha_ingreso", "Fecha de ingreso a la empresa", "date", true],
      ["fecha_firma_contrato", "Fecha de firma del contrato", "date", true],
      [
        "tipo_de_contrato",
        "Tipo de contrato",
        "text",
        true,
        "Tipo de contrato",
      ],
      ["fecha_inicio_contrato", "Fecha de inicio de contrato", "date", true],
      [
        "fecha_conclusion_o_vencimiento_contrato",
        "Fecha de conclusión o vencimiento",
        "date",
        true,
      ],
      ["estado_laboral", "Estado laboral", "text", true, "Estado Laboral"],
      ["fecha_retiro", "Fecha de retiro, si corresponde", "date", false],
      [
        "motivo_retiro",
        "Motivo de retiro, si corresponde",
        "text",
        false,
        "Detalle opcional",
      ],
      [
        "telefono_corporativo",
        "Celular corporativo, si corresponde",
        "tel",
        false,
        "+591",
      ],
      [
        "correo_corporativo",
        "Correo corporativo",
        "email",
        true,
        "nombre@proeza.com",
      ],
    ],
  },
  {
    key: "datos_seguridad_social",
    title: "Seguridad social",
    sub: "Obligaciones y documentos",
    desc: "Registros de seguridad social y compromisos del colaborador.",
    fields: [
      [
        "numero_cua_o_nua",
        "Número CUA/NUA",
        "text",
        true,
        "Número de registro",
      ],
      [
        "numero_seguro_de_salud",
        "Número de seguro de salud",
        "text",
        true,
        "Número de afiliación",
      ],
      [
        "registro_rc_iva",
        "Registro o condición respecto al RC-IVA",
        ["Dependiente", "Independiente"],
        true,
        "Seleccionar condición",
      ],
    ],
  },
];
const LISTS = {
  0: {
    key: "licencias_conducir",
    title: "Licencia de conducir",
    help: "Puede registrar más de una licencia.",
    add: "Añadir otra licencia",
    fields: [
      ["tipo_licencia", "Tipo de licencia", "text", true, "Ej. Categoría B"],
      ["numero_licencia", "Número de licencia", "text", true, "Número"],
      ["fecha_venc_licencia", "Fecha de vencimiento", "date", true],
    ],
  },
  2: {
    key: "compromisos",
    title: "Compromisos",
    help: "Registra uno o varios compromisos y sus fechas de expiración.",
    add: "Añadir compromiso",
    fields: [
      ["descripcion", "Compromiso", "text", true, "Describe el compromiso"],
      ["fecha_vencimiento", "Fecha de expiración", "date", false],
    ],
  },
};

export const isFilled = (row) =>
  Object.entries(row).some(([k, v]) => k !== "key" && k !== "id" && v);
export const newRow = () => ({ key: crypto.randomUUID() });

function Field({
  def: [_, label, type, required, placeholder],
  value,
  onChange,
  disabled,
  other,
}) {
  const props = {
    value: value ?? "",
    required,
    disabled,
    onChange: (e) => onChange(e.target.value),
  };
  let input = <input type={type} placeholder={placeholder} {...props} />;
  if (Array.isArray(type)) {
    const custom = other && value && !type.includes(value);
    const options =
      !other && value && !type.includes(value) ? [...type, value] : type;
    input = (
      <>
        <select {...props} value={custom ? "Otro" : (value ?? "")}>
          <option value="">{placeholder}</option>
          {options.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
        {other && (custom || value === "Otro") && (
          <input
            className="slide-in"
            placeholder="Especificar"
            {...props}
            value={value === "Otro" ? "" : value}
            onChange={(e) => onChange(e.target.value || "Otro")}
          />
        )}
      </>
    );
  }
  // console.log(input);
  return (
    <label className="field">
      <span>
        {label}
        {required && <em> *</em>}
      </span>
      {input}
    </label>
  );
}
export default function ProfileSection({
  step,
  data,
  lic_added,
  compromisos_added,
  setData,
  disabled,
}) {
  const { key, fields } = STEPS[step];
  const list = LISTS[step];
  const rows = list ? data[list.key] : [];
  const setRows = (next) => setData({ ...data, [list.key]: next });
  // console.log(JSON.stringify(lic_added));
  return (
    <div className="slide-in" key={step}>
      <div className="fields">
        {fields.map((f) => (
          <Field
            key={f[0]}
            def={f}
            value={data[key][f[0]]}
            onChange={(v) =>
              setData({ ...data, [key]: { ...data[key], [f[0]]: v } })
            }
            disabled={disabled}
            other={f[0] === "sucursal"}
          />
        ))}
      </div>
      {list && (
        <div className="box">
          <h4>{list.title}</h4>
          <small>{list.help}</small>
          {rows.map((row, i) => (
            <div
              className="list-row slide-in"
              key={row.key}
              style={{ "--cols": list.fields.length }}
            >
              {/* {console.log(`row id: ${row.id}`)} */}
              {list.fields.map((f) => (
                <Field
                  key={f[0]}
                  disabled={
                    row.id == undefined
                      ? // row.id === lic_added.id || row.id === compromisos_added.id
                        false
                      : true
                  }
                  value={row[f[0]]}
                  def={[f[0], f[1], f[2], f[3] && isFilled(row), f[4]]}
                  onChange={(v) =>
                    setRows(
                      rows.map((r, j) => (j === i ? { ...r, [f[0]]: v } : r)),
                    )
                  }
                />
              ))}
              {!disabled && (
                <button
                  className="remove"
                  onClick={() => setRows(rows.filter((_, j) => j !== i))}
                  aria-label="Quitar"
                >
                  <X size={15} />
                </button>
              )}
            </div>
          ))}
          {!disabled && (
            <button
              className="add"
              onClick={() => {
                setRows([...rows, newRow()]);
              }}
            >
              <Plus size={15} /> {list.add}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
