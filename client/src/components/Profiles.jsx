import { useState } from "react";
import { MoreHorizontal, Phone, Search } from "lucide-react";
import { useProfiles } from "../contexts/ProfileContext";

const COLORS = [
  ["#e5dcef", "#3b1b63"],
  ["#fff3c4", "#8a6d00"],
  ["#fde4ea", "#b02a52"],
  ["#e6eeff", "#3b4db0"],
];

export default function Profiles({ onOpen, onHistory }) {
  const { profiles, deleteProfile } = useProfiles();
  const [query, setQuery] = useState("");
  const [menu, setMenu] = useState(null);
  const q = query.toLowerCase();
  const list = (Array.isArray(profiles) ? profiles : []).filter(
    ({ datos_personales: p, datos_laborales: l }) =>
      [p.nombre_completo, l?.correo_corporativo, l?.cargo]
        .join(" ")
        .toLowerCase()
        .includes(q),
  );

  return (
    <>
      <label className="search">
        <Search size={17} />
        <input
          placeholder="Buscar por nombre, correo o cargo..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <h3>{list.length} Colaboradores</h3>
      <div className="table">
        <div className="row head">
          <span>COLABORADOR</span>
          <span>CARGO Y ÁREA</span>
          <span>OFICINA</span>
          <span>CONTACTO</span>
          <span />
        </div>
        {list.map(({ datos_personales: p, datos_laborales: l = {} }, i) => (
          <div className="row" key={p.id}>
            <span className="who">
              <i
                className={`avatar ${["purple", "yellow", "red", "blue"][i % 4]}`}
              >
                {p.nombre_completo
                  .split(" ")
                  .slice(0, 2)
                  .map((w) => w[0])
                  .join("")}
              </i>
              <span>
                <strong>{p.nombre_completo}</strong>
                <small>{l.correo_corporativo}</small>
              </span>
            </span>
            <span>
              <strong>{l.cargo}</strong>
              <small>{l.area}</small>
            </span>
            <span>{l.sucursal}</span>
            <span>
              <Phone size={15} /> +591{" "}
              {l.telefono_corporativo || p.celular_personal}
            </span>
            <span className="actions">
              <button
                onClick={() => setMenu(menu === p.id ? null : p.id)}
                aria-label="Opciones"
              >
                <MoreHorizontal />
              </button>
              {menu === p.id && (
                <div className="menu" onMouseLeave={() => setMenu(null)}>
                  <button
                    onClick={() => {
                      setMenu(null);
                      onOpen(p.id);
                    }}
                  >
                    Ver perfil
                  </button>
                  <button
                    onClick={() => {
                      setMenu(null);
                      onHistory(p.id);
                    }}
                  >
                    Ver historial de cambios
                  </button>
                  <button
                    onClick={() => {
                      setMenu(null);
                      deleteProfile(p.id);
                    }}
                  >
                    Eliminar perfil
                  </button>
                </div>
              )}
            </span>
          </div>
        ))}
      </div>
    </>
  );
}
