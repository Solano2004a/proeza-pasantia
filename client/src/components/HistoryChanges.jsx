import { useEffect, useState } from "react";
import { Folder, Search, X } from "lucide-react";
import { useProfiles } from "../contexts/ProfileContext";
import { STEPS } from "./ProfileSection";

const date = (s) => (s ? s.slice(0, 10).split("-").reverse().join("/") : "—");

function details(e) {
  if (e.accion && e.tipo_licencia)
    return [
      "Licencia de conducir",
      `acción → ${e.accion}`,
      [
        ["Tipo de Licencia", e.tipo_licencia],
        ["Número de Licencia", e.numero_licencia],
        ["Fecha de vencimiento", date(e.fecha_venc_licencia)],
      ],
    ];
  if (e.accion)
    return [
      "Compromiso",
      `acción → ${e.accion}`,
      [
        ["Descripción", e.descripcion || e.desripcion],
        ["Fecha de vencimiento", date(e.fecha_vencimiento || e.fecha_venc)],
      ],
    ];
  const field = e.campo || e.Campo;
  const label =
    STEPS.flatMap((s) => s.fields).find((f) => f[0] === field)?.[1] || field;
  return [
    label,
    `${e.valor_anterior ?? "—"} → ${e.valor_posterior ?? "—"}`,
    [],
  ];
}

export default function HistoryChanges({ id, onClose, onExit }) {
  const { profiles, getProfileHistory } = useProfiles();
  const [items, setItems] = useState(null);
  const [query, setQuery] = useState("");
  const person = profiles.find?.((p) => p.datos_personales.id === id)
    ?.datos_personales.nombre_completo;

  useEffect(() => {
    getProfileHistory(id)
      .then((h) =>
        setItems(
          Object.values(h)
            .flat()
            .sort((a, b) =>
              b.fecha_modificacion.localeCompare(a.fecha_modificacion),
            ),
        ),
      )
      .catch(onClose);
  }, [id]);

  const groups = {};
  (items || []).forEach((e) => {
    const [title, change, extra] = details(e);
    const day = new Date(
      e.fecha_modificacion.replace(" ", "T"),
    ).toLocaleDateString("es", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    if (
      ![title, day, date(e.fecha_modificacion)]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase())
    )
      return;
    (groups[day] ||= []).push({
      title,
      change,
      extra,
      time: e.fecha_modificacion.slice(11, 16),
    });
  });

  return (
    <div className="overlay">
      <div className="modal" role="dialog" aria-modal="true">
        <div className="modal-head">
          <Folder />
          <h2>Historial de cambios</h2>
          <button className="push" onClick={onExit} aria-label="Cerrar">
            <X />
          </button>
        </div>
        <div className="history-bar">
          <label className="search">
            <Search size={15} />
            <input
              placeholder="Buscar por nombre del campo o fecha"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <span>{person}</span>
        </div>
        <div className="modal-body">
          {!items && <p>Cargando...</p>}
          {items && !Object.keys(groups).length && (
            <p>No hay cambios para mostrar.</p>
          )}
          {Object.entries(groups).map(([day, list]) => (
            <div key={day} className="slide-in">
              <small>Cambios - {day}</small>
              {list.map((c, i) => (
                <div className="entry" key={i}>
                  <time>{c.time}</time>
                  <p>
                    <strong>{c.title}:</strong> {c.change}
                  </p>
                  {c.extra.map(([k, v]) => (
                    <p key={k}>
                      <strong>{k}:</strong> {v}
                    </p>
                  ))}
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className="modal-foot">
          <button className="btn soft push" onClick={onClose}>
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
