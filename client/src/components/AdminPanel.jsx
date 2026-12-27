import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "./Sidebar";
import Calendario from "./Calendar";
import Profiles from "./Profiles";
import CreateProfile from "./CreateProfile";
import ViewProfile from "./ViewProfile";
import HistoryChanges from "./HistoryChanges";
import { useProfiles } from "../contexts/ProfileContext";

const HEAD = {
  calendar: [
    "Calendario",
    "Organiza y anticipa las fechas importantes de tu equipo.",
  ],
  profiles: [
    "Perfiles",
    "Organiza y anticipa las fechas importantes de tu equipo.",
  ],
  create: [
    "Crear perfil",
    "Registra la información personal, laboral y documental del colaborador.",
  ],
};

export default function AdminPanel() {
  const navigate = useNavigate();

  const [section, setSection] = useState("calendar");
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  const [modal, setModal] = useState(null); // {type: "ver" | "historial", id}
  const [selectedProfileId, setSelectedProfileId] = useState(null);
  const [selectedHistoryId, setSelectedHistoryId] = useState(null);

  const [administrator, setAdministrator] = useState(null);

  const [currentFlow, setCurrentFlow] = useState("welcome");
  // welcome | admin | instructions | null

  const [administratorForm, setAdministratorForm] = useState({
    nombre: "",
    correo: "",
    usuario: "",
    pass: "",
    pass2: "",
  });

  // Returns the properties needed by each form input
  const getFormFieldProperties = (fieldName) => ({
    value: administratorForm[fieldName],
    onChange: (event) =>
      setAdministratorForm({
        ...administratorForm,
        [fieldName]: event.target.value,
      }),
    required: true,
  });

  const [pageTitle, pageSubtitle] = HEAD[section];

  // Saves administrator information
  const saveAdministrator = (event) => {
    event.preventDefault();

    if (administratorForm.pass !== administratorForm.pass2) {
      return alert("Las contraseñas no coinciden");
    }

    const isFirstAdministrator = !administrator;

    setAdministrator(administratorForm);

    setCurrentFlow(isFirstAdministrator ? "instructions" : null);
  };

  const openProfile = (id) => {
    setModal({ type: "ver", id });
  };
  const openHistory = (id) => {
    setModal({ type: "historial", id });
  };

  return (
    <div className="app">
      <Sidebar
        section={section}
        setSection={setSection}
        collapsed={isSidebarCollapsed}
        setCollapsed={setIsSidebarCollapsed}
        admin={administrator}
        showAdmin={() => setCurrentFlow("admin")}
        onLogout={() => navigate("/")}
      />

      <main className="main">
        <header className="topbar">
          <div>
            <h1>{pageTitle}</h1>
            <p>{pageSubtitle}</p>
          </div>

          <button className="bell">
            <i className="bi bi-bell" />
            <u />
          </button>
        </header>

        <div className="content">
          {section === "calendar" && <Calendario onOpen={openProfile} />}

          {section === "profiles" && (
            <Profiles onOpen={openProfile} onHistory={openHistory} />
          )}

          {section === "create" && (
            <CreateProfile onDone={() => setSection("profiles")} />
          )}
        </div>
      </main>

      {modal?.type == "ver" && (
        <ViewProfile
          id={modal?.id}
          onClose={() => setModal(null)}
          onHistory={() => openHistory(modal?.id)}
        />
      )}

      {modal?.type == "historial" && (
        <HistoryChanges
          id={modal?.id}
          onClose={() => openProfile(modal?.id)}
          onExit={() => setModal(null)}
        />
      )}

      {/* {currentFlow === "welcome" && (
        <div className="overlay">
          <div className="modal-x md">
            <h4>Bienvenido al panel administrativo</h4>

            <p>
              El primer paso es configurar tu perfil administrativo. Por favor,
              completa los campos requeridos en esta sección antes de continuar
            </p>

            <div className="text-end">
              <button
                className="btn-p sm"
                onClick={() => setCurrentFlow("admin")}
              >
                Ir a perfil administrativo
              </button>
            </div>
          </div>
        </div>
      )} */}

      {/* {currentFlow === "admin" && (
        <div className="overlay">
          <form className="modal-x xl" onSubmit={saveAdministrator}>
            <h3 className="light">Datos del administrador</h3>

            <small className="muted d-block mb-4">
              Por favor, completa el registro del perfil de administrador
            </small>

            <div className="row g-3">
              <div className="col-md-6">
                <label className="lbl">Nombre Completo</label>

                <input
                  className="form-control"
                  {...getFormFieldProperties("nombre")}
                />

                <label className="lbl mt-3">nombre de usuario</label>

                <input
                  className="form-control"
                  {...getFormFieldProperties("usuario")}
                />

                <small className="note">
                  Nota: El nombre de usuario y contraseña establecidos podrán
                  ser utilizados la próxima vez que se inicie sesión
                </small>
              </div>

              <div className="col-md-6">
                <label className="lbl">correo corporativo</label>

                <input
                  className="form-control"
                  type="email"
                  {...getFormFieldProperties("correo")}
                />

                <label className="lbl mt-3">contraseña</label>

                <input
                  className="form-control"
                  type="password"
                  {...getFormFieldProperties("pass")}
                />

                <label className="lbl mt-3">confirmar contraseña</label>

                <input
                  className="form-control"
                  type="password"
                  {...getFormFieldProperties("pass2")}
                />
              </div>
            </div>

            <div className="text-end mt-3 d-flex justify-content-end gap-2">
              {administrator && (
                <button
                  type="button"
                  className="btn-w sm"
                  onClick={() => setCurrentFlow(null)}
                >
                  Cancelar
                </button>
              )}

              <button className="btn-p sm">Guardar cambios</button>
            </div>
          </form>
        </div>
      )} */}

      {/* {currentFlow === "instructions" && (
        <div className="overlay">
          <div className="modal-x md">
            <h4>Instrucciones básicas</h4>

            <p>
              Perfecto! Ahora puedes crear perfiles de empleados de Proeza en la
              sección “Crear perfil” y visualizar todos los perfiles que crees
              en “Perfiles”. Cuando exista algún evento próximo de acuerdo a la
              información que completes sobre los perfiles al crearlos o
              editarlos, aparecerá en “Calendario”.
            </p>

            <div className="text-end">
              <button className="btn-g" onClick={() => setCurrentFlow(null)}>
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )} */}
    </div>
  );
}
