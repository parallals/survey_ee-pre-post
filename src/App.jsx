import { useEffect, useState } from "react";
import PreludioComponent from "./components/preludio.tsx";
import Cuestionario1Component from "./components/pre-test.tsx";
import Cuestionario2Component from "./components/post-test.tsx";
import EntremedioComponent, { URL_PAGINA_A, URL_PAGINA_B } from "./components/entremedio.tsx";
import { guardarFase, guardarPersonal } from "./lib/supabase.js";

// Nombres con los que se guarda el progreso en el navegador (localStorage)
const CLAVE = "survey_ee_estado";
const CLAVE_GRUPO_ANTIGUA = "survey_ee_grupo"; // ya no se usa; solo se borra


// Si la URL tiene ?nuevo, se borra el progreso guardado y se quita el parámetro de la URL
// TODO: (Para Testeo) (Borrar dsp)
if (new URLSearchParams(window.location.search).has("nuevo")) {
  borrarGuardado();
  window.history.replaceState(null, "", window.location.pathname);
}

// Lee el progreso guardado; si no hay, crea uno nuevo.
// estado = { participante, grupo, paso, pendiente }
function cargarEstado() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE));
    // Después del preludio, el progreso solo sirve si ya tiene grupo asignado
    if (guardado?.participante && guardado?.paso &&
        (guardado.paso === "preludio" || guardado.grupo)) {
      return guardado;
    }
  } catch {
    // localStorage bloqueado o con datos dañados: se empieza de cero
  }

  return {
    participante: crypto.randomUUID(),
    grupo: null,     // "A" o "B": lo entrega la base de datos tras el preludio
    paso: "preludio",
    pendiente: null, // respuestas que todavía no llegan a Supabase
  };
}

function borrarGuardado() {
  try {
    localStorage.removeItem(CLAVE);
    localStorage.removeItem(CLAVE_GRUPO_ANTIGUA);
  } catch { /* sin localStorage */ }
}

export default function App() {
  const [estado, setEstado] = useState(cargarEstado);
  const { participante, grupo, paso, pendiente } = estado;
  const [guardando, setGuardando] = useState(false);
  const [fallo, setFallo] = useState(false);

  // Cada vez que cambia el estado, se copia al navegador
  useEffect(() => {
    try { localStorage.setItem(CLAVE, JSON.stringify(estado)); } catch { /* sin localStorage */ }
  }, [estado]);

  // Al abrir la página: si quedaron respuestas sin enviar, se reintenta solo
  useEffect(() => {
    if (pendiente) enviar(pendiente);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Envía a Supabase lo pendiente y, si sale bien, avanza al paso siguiente
  async function enviar(p) {
    setGuardando(true);
    setFallo(false);
    try {
      if (p.fase === "personal") {
        // Guarda la información personal Y recibe el grupo asignado, en un solo paso.
        // Si se reintenta (por ejemplo, se cortó internet), devuelve el mismo grupo.
        const grupoAsignado = await guardarPersonal(participante, p.datos);
        setEstado((e) => ({ ...e, grupo: grupoAsignado, paso: p.siguiente, pendiente: null }));
      } else {
        await guardarFase(participante, grupo, p.fase, p.datos);
        setEstado((e) => ({ ...e, paso: p.siguiente, pendiente: null }));
      }
    } catch (err) {
      console.error(err);
      setFallo(true);
    } finally {
      setGuardando(false);
    }
  }

  // Primero deja las respuestas guardadas en el navegador, después las envía.
  // Así, si se cae internet o se cierra la página, no se pierden.
  function completar(fase, datos, siguiente) {
    const p = { fase, datos, siguiente };
    setEstado((e) => ({ ...e, pendiente: p }));
    enviar(p);
  }


  if (pendiente && fallo && !guardando) {
    return (
      <Mensaje
        titulo="No pudimos guardar tus respuestas"
        texto="Tus respuestas quedaron guardadas en este navegador. Revisa tu conexión a internet e inténtalo de nuevo."
      >
        <button onClick={() => enviar(pendiente)}>Reintentar</button>
      </Mensaje>
    );
  }
  if (pendiente || guardando) {
    return <Mensaje titulo="Guardando tus respuestas…" />;
  }

  if (paso === "preludio") {
    return <PreludioComponent onComplete={(datos) => completar("personal", datos, "cuestionario1")} />;
  }
  else if (paso === "cuestionario1") {
    return <Cuestionario1Component onComplete={(datos) => completar("pre", datos, "entremedio")} />;
  }
  else if (paso === "entremedio") {
    // Entremedio no envía nada: anota cuánto tardó en la experiencia
    // (se guarda junto con el post-test) y pasa al siguiente paso
    return (
      <EntremedioComponent
        grupo={grupo}
        onComplete={(minutos) =>
          setEstado((e) => ({ ...e, minutosExperiencia: minutos, paso: "cuestionario2" }))
        }
      />
    );
  }
  else if (paso === "cuestionario2") {
    return (
      <Cuestionario2Component
        onComplete={(datos) =>
          completar("post", { ...datos, minutos_experiencia: estado.minutosExperiencia ?? null }, "fin")
        }
      />
    );
  }

  return (
    <Mensaje
      titulo="¡Gracias por participar en esta evaluación!"
      texto={ {grupo} == "A" ? "De dos métodos de enseñanza, te ha tocado leer el comic de 'Peak Oil' de Stuart McMillen." : "De dos métodos de enseñanza, te ha tocado realizar una actividad 'Explorable Explanation', hecha por la estudiante Francy Jélvez."
      }
    >
      <p>
        Aquí puedes ver las dos opciones: <br/>
        <a href={URL_PAGINA_A} target="_blank" rel="noopener noreferrer">La herramienta A, comic de "Peak Oil" de Stuart McMillen</a>
        <br/>
        <br/>
        <a href={URL_PAGINA_B} target="_blank" rel="noopener noreferrer">La herramienta B, una "Explorable Explanation", hecha por la estudiante Francy Jélvez</a>
      </p>

      <p>
        Y además si quieres saber más sobre el tema, puedes ver más cosas aquí: <br/>
        +-
      </p>
    </Mensaje>
  );
}

function Mensaje({ titulo, texto, children }) {
  return (
    <div
      style={{
        flex: 1, // ocupa todo el alto de #root (que es flex en columna)
        display: "flex",
        flexDirection: "column",
        justifyContent: "center", // centrado vertical
        alignItems: "center", // centrado horizontal
        padding: "2rem",
        textAlign: "center",
      }}
    >
      <h2>{titulo}</h2>
      {texto && <p>{texto}</p>}
      {children}
    </div>
  );
}