import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

const BASE_URL = "http://localhost:5000/api";
const ProfileContext = createContext();
function ProfileProvider({ children }) {
  const [profiles, setProfiles] = useState([]);
  //this one is for getting a request to show in request details
  const [currentRequest, setCurrentRequest] = useState({});

  const fetchProfiles = useCallback(async function fetchProfiles() {
    try {
      const res = await fetch(`${BASE_URL}/profiles`);
      const data = await res.json();

      // console.log(studentsData);
      setProfiles(data);
      console.log(data);
    } catch {
      alert("Hubo un error al intentar obtener los perfiles");
    }
  }, []);
  //we do it like this because we want to call fetchProfiles function in the other callbacks, because
  //patchProfile does not return a state changing and it needs to refresh the updated data, and it can do it in this way
  //preventing future logic errors
  useEffect(
    function () {
      fetchProfiles();
    },
    [fetchProfiles],
  );

  const getProfileById = useCallback(async function getProfileById(id) {
    try {
      const res = await fetch(`${BASE_URL}/profiles/${id}`);
      const data = await res.json();
      // console.log(data);
      return data;
    } catch {
      alert("Hubo un error al intentar obtener el perfil");
    }
  }, []);

  async function deleteProfile(id_profile) {
    try {
      await fetch(`${BASE_URL}/profiles/${id_profile}`, { method: "DELETE" });
      setProfiles((profiles) =>
        profiles.filter((p) => p.datos_personales.id !== id_profile),
      );
      await fetchProfiles();
    } catch {
      alert("Hubo un error al intentar eliminar perfil");
    }
  }

  async function createProfile(profile) {
    console.log(JSON.stringify(profile));
    try {
      const res = await fetch(`${BASE_URL}/profiles`, {
        method: "POST",
        body: JSON.stringify(profile),
        headers: {
          "Content-Type": "application/json",
        },
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      setProfiles((old) => [data, ...old]);
      // console.log(requests);
    } catch (e) {
      alert(`Hubo un error al intentar crear el perfil: ${e}`);
      throw new Error(e);
    }
  }

  const updateProfile = useCallback(
    async function updateProfile(
      id_profile,
      fields,
      list_compromisos,
      list_licencias,
      list_ids_licencias_deleted,
      list_ids_compromisos_deleted,
    ) {
      if (list_compromisos.length > 0) {
        await postCompromisos(id_profile, list_compromisos);
      }
      if (list_licencias.length > 0) {
        await postLicencias(id_profile, list_licencias);
      }
      if (list_ids_licencias_deleted.length > 0) {
        for (const id_licencia of list_ids_licencias_deleted) {
          await deleteLicencia(id_profile, id_licencia);
        }
      }
      if (list_ids_compromisos_deleted.length > 0) {
        for (const id_compromiso of list_ids_compromisos_deleted) {
          await deleteCompromiso(id_profile, id_compromiso);
        }
      }
      if (Object.values(fields).some((value) => value !== null)) {
        try {
          await fetch(`${BASE_URL}/profiles/${id_profile}`, {
            method: "PATCH",
            body: JSON.stringify(fields),
            headers: {
              "Content-Type": "application/json",
            },
          });
        } catch (e) {
          alert("Hubo un error al intentar actualizar campos de perfil");
          throw new Error(e);
        }
      }
      await fetchProfiles();
    },
    [fetchProfiles],
  );

  async function postCompromisos(id_profile, list_compromisos) {
    console.log(JSON.stringify(list_compromisos));
    try {
      const res = await fetch(
        `${BASE_URL}/profiles/${id_profile}/compromisos`,
        {
          method: "POST",
          body: JSON.stringify(list_compromisos),
          headers: {
            "Content-Type": "application/json",
          },
        },
      );
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
    } catch (e) {
      alert("Ocurrió un error al intentar agregar compromisos al perfil.");
      throw new Error(e);
    }
  }

  async function postLicencias(id_profile, list_licencias) {
    try {
      const res = await fetch(
        `${BASE_URL}/profiles/${id_profile}/licencias_conducir`,
        {
          method: "POST",
          body: JSON.stringify(list_licencias),
          headers: {
            "Content-Type": "application/json",
          },
        },
      );
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
    } catch (e) {
      alert("Ocurrió un error al intentar agregar licencias al perfil.");
      throw new Error(e);
    }
  }

  async function deleteCompromiso(id_profile, id_compromiso) {
    try {
      const res = await fetch(
        `${BASE_URL}/profiles/${id_profile}/compromisos/${id_compromiso}`,
        {
          method: "DELETE",
        },
      );
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
    } catch (e) {
      alert("Ocurrió un error al intentar eliminar compromiso del perfil.");
      throw new Error(e);
    }
  }

  async function deleteLicencia(id_profile, id_licencia) {
    try {
      const res = await fetch(
        `${BASE_URL}/profiles/${id_profile}/licencias_conducir/${id_licencia}`,
        {
          method: "DELETE",
        },
      );
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
    } catch (e) {
      alert("Ocurrió un error al intentar eliminar licencia del perfil.");
      throw new Error(e);
    }
  }

  const getProfileHistory = useCallback(async function getProfileHistory(
    id_profile,
  ) {
    try {
      const res = await fetch(`${BASE_URL}/profiles/${id_profile}/history`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      return data;
    } catch (e) {
      alert("Ocurrió un error al intentar obtener historial del perfil.");
      throw new Error(e);
    }
  }, []);

  return (
    <ProfileContext.Provider
      value={{
        profiles,
        deleteProfile,
        createProfile,
        getProfileById,
        updateProfile,
        getProfileHistory,
      }}
    >
      {children}
    </ProfileContext.Provider>
  );
}

function useProfiles() {
  const context = useContext(ProfileContext);
  if (!context)
    throw new Error(
      "se ha detectado un intento de uso de UseContext para perfiles fuera de su espacio asignado",
    );
  return context;
}

export { ProfileProvider, useProfiles };
