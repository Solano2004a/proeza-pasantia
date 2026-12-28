import { useEffect, useRef, useState } from "react";
import { Briefcase, Check, History, Users, X } from "lucide-react";
import { useProfiles } from "../contexts/ProfileContext";
import ProfileSection, { STEPS, isFilled } from "./ProfileSection";

const LISTS = ["licencias_conducir", "compromisos"];

const toForm = (p) => ({
  ...p,
  datos_seguridad_social: p.datos_seguridad_social || {},
  licencias_conducir: (p.licencias_conducir || []).map((r) => ({
    ...r,
    key: r.id,
  })),
  compromisos: (p.compromisos || []).map((r) => ({
    ...r,
    key: r.id,
    fecha_vencimiento: r.fecha_vencimiento,
  })),
});

// Compara con el original y arma los argumentos de updateProfile
function changes(before, after) {
  //almacena los cambios de los campos de primer nivel
  const fields = {};
  STEPS.forEach(({ key, fields: defs }) => {
    const diff = defs
      .map(([f]) => f)
      .filter((f) => (before[key][f] || null) !== (after[key][f] || null));
    fields[key] = diff.length
      ? Object.fromEntries(diff.map((f) => [f, after[key][f] || null]))
      : null;
  });
  //almacena los cambios de las listas (licencias y compromisos)
  // No hay PATCH para licencias/compromisos: editar = eliminar y volver a crear
  const [lic, compromisos] = LISTS.map((name) => {
    const same = (r) =>
      before[name].some(
        (o) => o.id === r.id && JSON.stringify(o) === JSON.stringify(r),
      );
    return {
      added: after[name]
        .filter((r) => isFilled(r) && !same(r))
        .map(({ id, key, ...r }) => r),
      removed: before[name]
        .filter(
          (o) =>
            !after[name].some((r) => JSON.stringify(r) === JSON.stringify(o)),
        )
        .map((o) => o.id),
    };
  });
  compromisos.added = compromisos.added.map(({ fecha_vencimiento, ...r }) => ({
    ...r,
    fecha_vencimiento,
  }));

  //checks for new entities or removed entities in compromisos or licencias
  const dirty =
    Object.values(fields).some(Boolean) ||
    [lic, compromisos].some((l) => l.added.length || l.removed.length);

  return { fields, lic, compromisos, dirty };
}

export default function ViewProfile({ id, onClose, onHistory }) {
  const { getProfileById, updateProfile } = useProfiles();
  const [original, setOriginal] = useState(null);
  const [data, setData] = useState(null);
  const [step, setStep] = useState(0);
  const [cacheofCompromisos, setCacheofCompromisos] = useState(null);
  const [editing, setEditing] = useState(false);
  const [warning, setWarning] = useState(null); // acción pendiente
  const [saving, setSaving] = useState(false);
  const modal = useRef(null);

  async function load() {
    const p = await getProfileById(id);
    if (!p?.datos_personales) return onClose();
    const form = toForm(p);
    setOriginal(form);
    setData(form);
  }
  useEffect(() => {
    load();
  }, [id]);
  if (!data) return null;

  const diff = changes(original, data);
  const leave = (action) => (diff.dirty ? setWarning(() => action) : action());
  const Icon = [Users, Briefcase, Check][step];
  const cancel = () => {
    setData(original);
    setEditing(false);
  };

  async function save() {
    // Los campos ocultos de otros pasos ya fueron cargados; se valida el paso visible
    const valid = [...modal.current.querySelectorAll("input, select")].every(
      (el) => el.reportValidity(),
    );
    if (!valid) return;
    setSaving(true);
    try {
      await updateProfile(
        id,
        diff.fields,
        diff.compromisos.added,
        diff.lic.added,
        diff.lic.removed,
        diff.compromisos.removed,
      );
      await load();
      setEditing(false);
      setCacheofCompromisos(null);
    } catch {
      /* el contexto ya muestra la alerta */
    }
    setSaving(false);
  }

  const goTo = (n) => {
    const valid =
      !editing ||
      [...modal.current.querySelectorAll("input, select")].every((el) =>
        el.reportValidity(),
      );
    if (valid) setStep(n);
  };

  return (
    <div className="overlay">
      <div className="modal" ref={modal} role="dialog" aria-modal="true">
        <div className="modal-head">
          <Icon />
          <h2>{STEPS[step].title}</h2>
          <button
            className="tip push"
            data-tip="Ver historial de cambios"
            onClick={() => leave(onHistory)}
            aria-label="Ver historial de cambios"
          >
            <History />
          </button>
          <button onClick={() => leave(onClose)} aria-label="Cerrar">
            <X />
          </button>
        </div>
        <div className="modal-body">
          <ProfileSection
            step={step}
            data={data}
            lic_added={diff.lic.added}
            compromisos_added={diff.compromisos.added}
            // cacheofCompromisos={cacheofCompromisos}
            // setCacheofCompromisos={setCacheofCompromisos}
            setData={setData}
            disabled={!editing}
          />
        </div>
        <div className="modal-foot">
          {editing ? (
            <>
              <button className="btn" onClick={cancel}>
                Cancelar
              </button>
              <button
                className="btn primary"
                onClick={save}
                disabled={saving || !diff.dirty}
              >
                {saving ? "Guardando..." : "Guardar cambios"}
              </button>
            </>
          ) : (
            <button className="btn soft" onClick={() => setEditing(true)}>
              Habilitar edición
            </button>
          )}
          <button
            className="btn push"
            onClick={step ? () => goTo(step - 1) : () => leave(onClose)}
          >
            {step ? "Anterior" : "Cerrar"}
          </button>
          <button
            className="btn soft"
            onClick={step < 2 ? () => goTo(step + 1) : () => leave(onClose)}
          >
            {step < 2 ? "Siguiente" : "Cerrar"}
          </button>
        </div>
      </div>
      {warning && (
        <div className="overlay">
          <div className="modal small" role="alertdialog">
            <div className="modal-head">
              <h2>Advertencia</h2>
              <button
                className="push"
                onClick={() => setWarning(null)}
                aria-label="Cerrar aviso"
              >
                <X />
              </button>
            </div>
            <p>
              Los cambios realizados no se guardarán. ¿Desea cerrar el perfil de
              todos modos?
            </p>
            <div className="modal-foot">
              <button className="btn push" onClick={() => setWarning(null)}>
                Cancelar
              </button>
              <button className="btn soft" onClick={warning}>
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
