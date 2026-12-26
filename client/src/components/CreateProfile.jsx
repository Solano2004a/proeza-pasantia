import { useRef, useState } from "react";
import {
  Briefcase,
  Check,
  ChevronLeft,
  ChevronRight,
  Users,
} from "lucide-react";
import { useProfiles } from "../contexts/ProfileContext";
import ProfileSection, { STEPS, isFilled, newRow } from "./ProfileSection";

const empty = () => ({
  datos_personales: {},
  datos_laborales: {},
  datos_seguridad_social: {},
  licencias_conducir: [newRow()],
  compromisos: [newRow()],
});

export default function CreateProfile({ onDone }) {
  const { createProfile } = useProfiles();
  const [data, setData] = useState(empty);
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const card = useRef(null);
  const Icon = [Users, Briefcase, Check][step];

  async function next() {
    const valid = [...card.current.querySelectorAll("input, select")].every(
      (el) => el.reportValidity(),
    );
    if (!valid) return;
    if (step < 2) return setStep(step + 1);
    const body = {};
    STEPS.forEach(({ key, fields }) => {
      body[key] = Object.fromEntries(
        fields.map(([f]) => [f, data[key][f] || null]),
      );
    });
    body.licencias_conducir = data.licencias_conducir
      .filter(isFilled)
      .map(({ key, ...r }) => r);
    body.compromisos = data.compromisos
      .filter(isFilled)
      .map(({ key, ...r }) => ({
        ...r,
        fecha_vencimiento: r.fecha_vencimiento || null,
      }));
    setSaving(true);
    try {
      await createProfile(body);
      onDone();
    } catch {
      setSaving(false); // el contexto ya muestra la alerta
    }
  }

  return (
    <div className="create">
      <div className="crumbs">
        <button onClick={onDone}>Perfiles</button> <ChevronRight size={14} />{" "}
        Nuevo perfil
      </div>
      <ol className="stepper">
        {STEPS.map((s, i) => (
          <li
            key={s.key}
            className={i < step ? "done" : i === step ? "current" : ""}
          >
            <b>{i < step ? <Check size={15} /> : i + 1}</b>
            <span>
              <strong>{s.title}</strong>
              <small>{s.sub}</small>
            </span>
          </li>
        ))}
      </ol>
      <div className="panel" ref={card}>
        <div className="panel-head">
          <i>
            <Icon />
          </i>
          <div>
            <h2>{STEPS[step].title}</h2>
            <small>{STEPS[step].desc}</small>
          </div>
          <span className="badge">Paso {step + 1} de 3</span>
        </div>
        <div className="panel-body">
          <ProfileSection step={step} data={data} setData={setData} />
        </div>
        <div className="panel-foot">
          <button
            className="btn"
            onClick={step ? () => setStep(step - 1) : onDone}
          >
            {step ? (
              <>
                <ChevronLeft size={15} /> Anterior
              </>
            ) : (
              "Cancelar"
            )}
          </button>
          <button className="btn primary" onClick={next} disabled={saving}>
            {step < 2 ? (
              <>
                Continuar <ChevronRight size={15} />
              </>
            ) : saving ? (
              "Guardando..."
            ) : (
              "Crear perfil"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
