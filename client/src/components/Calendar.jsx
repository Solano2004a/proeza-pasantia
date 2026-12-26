import { useState } from "react";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { useProfiles } from "../contexts/ProfileContext";

const TYPES = {
  cumple: ["Cumpleaños", "red"],
  ci: ["Vencimiento de CI", "yellow"],
  aniversario: ["Aniversario de ingreso a la empresa", "purple"],
  licencia: ["Vencimiento de licencia de conducir", "orange"],
  compromiso: ["Vencimiento de compromiso", "gray"],
  contrato: ["Vencimiento de contrato", "blue"],
};
const DAYS = ["LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB", "DOM"];

function eventsOn(profiles, date) {
  const iso = date.toLocaleDateString("en-CA");
  const yearly = (d) =>
    d && d.slice(5) === iso.slice(5) && d.slice(0, 4) <= iso.slice(0, 4);
  return profiles.flatMap((p) => {
    const dp = p.datos_personales,
      dl = p.datos_laborales || {};
    const found = [
      yearly(dp.fecha_nacimiento) && "cumple",
      dp.vencimiento_ci === iso && "ci",
      yearly(dl.fecha_ingreso) && dl.fecha_ingreso < iso && "aniversario",
      ...(p.licencias_conducir || []).map(
        (l) => l.fecha_venc_licencia === iso && "licencia",
      ),
      ...(p.compromisos || []).map(
        (c) => (c.fecha_vencimiento || c.fecha_venc) === iso && "compromiso",
      ),
      dl.fecha_conclusion_o_vencimiento_contrato === iso && "contrato",
    ].filter(Boolean);
    return found.map((type) => ({
      type,
      id: dp.id,
      name: dp.nombre_completo,
      email: dl.correo_corporativo,
    }));
  });
}

const Card = ({ e, onOpen }) => (
  <div className={`card ${TYPES[e.type][1]}`}>
    <strong>{e.name}</strong>
    <strong>{TYPES[e.type][0]}</strong>
    <small>{e.email}</small>
    <button onClick={() => onOpen(e.id)}>ver perfil</button>
  </div>
);

export default function Calendario({ onOpen }) {
  const { profiles } = useProfiles();
  const today = new Date();
  const [month, setMonth] = useState(
    new Date(today.getFullYear(), today.getMonth(), 1),
  );
  const [filter, setFilter] = useState("todos");
  const y = month.getFullYear(),
    m = month.getMonth();
  const offset = (month.getDay() + 6) % 7;
  const length = Math.ceil((offset + new Date(y, m + 1, 0).getDate()) / 7) * 7;
  const list = Array.isArray(profiles) ? profiles : [];
  const cells = Array.from({ length }, (_, i) => {
    const date = new Date(y, m, i - offset + 1);
    return {
      date,
      events: eventsOn(list, date).filter(
        (e) => filter === "todos" || e.type === filter,
      ),
    };
  });
  const total = cells
    .filter((c) => c.date.getMonth() === m)
    .reduce((n, c) => n + c.events.length, 0);
  const name = month.toLocaleDateString("es", { month: "long" });

  return (
    <>
      <div className="summary">
        <div className="total">
          <i>
            <Calendar />
          </i>
          <b>{total}</b> eventos este mes
        </div>
        <div className="legend">
          {Object.values(TYPES).map(([label, color]) => (
            <span key={label}>
              <i className={`dot ${color}`} />
              {label}
            </span>
          ))}
        </div>
      </div>
      <div className="panel">
        <div className="toolbar">
          <button
            className="btn"
            onClick={() => setMonth(new Date(y, m - 1, 1))}
            aria-label="Mes anterior"
          >
            <ChevronLeft size={16} />
          </button>
          <h2>
            <span>{name}</span> <em>{y}</em>
          </h2>
          <button
            className="btn"
            onClick={() => setMonth(new Date(y, m + 1, 1))}
            aria-label="Mes siguiente"
          >
            <ChevronRight size={16} />
          </button>
          <button
            className="btn push"
            onClick={() =>
              setMonth(new Date(today.getFullYear(), today.getMonth(), 1))
            }
          >
            Hoy
          </button>
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="todos">Todos los eventos</option>
            {Object.entries(TYPES).map(([k, [label]]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="grid slide-in" key={`${y}-${m}`}>
          {DAYS.map((d) => (
            <div key={d} className="weekday">
              {d}
            </div>
          ))}
          {cells.map(({ date, events }, i) => (
            <div
              key={date.toISOString()}
              className={`day ${date.getMonth() !== m ? "out" : ""}`}
            >
              <span
                className={
                  date.toDateString() === today.toDateString() ? "today" : "num"
                }
              >
                {date.getDate()}
              </span>
              {events.length > 2 ? (
                <div className="event">
                  <div className="chip gray">
                    +{events.length} eventos registrados
                  </div>
                  <div className={`pop ${i % 7 > 3 ? "left" : ""}`}>
                    {events.map((e, j) => (
                      <Card key={j} e={e} onOpen={onOpen} />
                    ))}
                  </div>
                </div>
              ) : (
                events.map((e, j) => (
                  <div className="event" key={j}>
                    <div className={`chip ${TYPES[e.type][1]}`}>{e.name}</div>
                    <div className={`pop ${i % 7 > 3 ? "left" : ""}`}>
                      <Card e={e} onOpen={onOpen} />
                    </div>
                  </div>
                ))
              )}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
