import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const clave = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

// Sin .env.local la app funciona igual, pero no guarda nada (modo prueba)
export const db = url && clave ? createClient(url, clave) : null;

if (!db) {
  console.warn("Falta la configuración de Supabase: la app funciona en modo prueba.");
}

// Guarda la información personal y devuelve el grupo asignado ("A" o "B").
// La base de datos asigna el grupo con menos participantes (empate = al azar).
export async function guardarPersonal(participante, datos) {
  if (!db) {
    // Modo prueba: sin base de datos, el grupo se sortea aquí
    const grupo = Math.random() < 0.5 ? "A" : "B";
    console.log("[modo prueba] personal", { participante, grupo, datos });
    return grupo;
  }

  const { data, error } = await db.rpc("guardar_personal", {   // ← db, no supabase
    p_participante: participante,
    p_datos: datos,
  });
  if (error) throw error;
  return data; // "A" o "B"
}

// Guarda las respuestas de una fase: "pre" o "post".
// Lanza un error si no se pudo guardar.
// El grupo va en todas las filas, así cada una dice a qué grupo pertenece.
export async function guardarFase(participante, grupo, fase, datos) {
  const fila = { participante, grupo, fase, datos };

  if (!db) {
    console.log("[modo prueba]", fila);
    return;
  }
  const { error } = await db.from("respuestas").insert(fila);

  // 23505 = esa fase ya estaba guardada (p. ej. reintento): no es un error
  if (error && error.code !== "23505") throw error;
}