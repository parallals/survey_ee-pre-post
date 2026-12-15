import { useState } from "react";
import { Model } from "survey-core";
import { Survey } from "survey-react-ui";
import "survey-core/survey-core.css";
import "survey-core/i18n/spanish";
import { MonochromeDark } from "survey-core/themes";

// Las dos páginas externas; a cada persona le toca una al azar (50/50)
export const URL_PAGINA_A = "https://www.stuartmcmillen.com/comic/peak-oil/#page-1";
export const URL_PAGINA_B = "http://buho.inf.udec.cl/~frjelvez2021/";

const estiloBoton =
  "display:inline-block;margin-top:48px;padding:12px 32px;border:2px solid #ffffff;border-radius:8px;" +
  "background:#000000;color:#fff;font-weight:600;text-decoration:none;";

function crearJson(url: string) {
  return {
    locale: "es",
    showCompletePage: false,
    completeText: "Ya terminé",
    pages: [{
      name: "Actividad",
      title: "Actividad",
      elements: [{
        type: "html",
        name: "enlaceActividad",
        html:
          "<p>Presiona el botón para abrir la actividad en una pestaña nueva. " +
          "Cuando termines, vuelve a esta pestaña y presiona <b>Ya terminé</b>.</p>" +
          `<p style="text-align:center"><a href="${url}" target="_blank" rel="noopener" style="${estiloBoton}">Ir a la actividad</a></p>`
      }]
    }]
  };
}

type Props = {
  grupo: "A" | "B"; // se sortea en App.jsx al iniciar
  // Avisa que terminó y entrega los segundos que pasaron entre el clic en
  // "Ir a la actividad" y el clic en "Ya terminé". Esta página no envía datos.
  onComplete?: (segundos: number) => void;
};

export default function EntremedioComponent({ grupo, onComplete }: Props) {
  const [survey] = useState(() => {
    const url = grupo === "A" ? URL_PAGINA_A : URL_PAGINA_B;
    // Momento del primer clic en el enlace (null = todavía no lo abre).
    // Si hace clic varias veces, se cuenta desde el primero.
    let inicio: number | null = null;

    const modelo = new Model(crearJson(url));
    modelo.applyTheme(MonochromeDark);

    // Al hacer clic en el enlace, empieza el temporizador
    modelo.onAfterRenderQuestion.add((_, options) => {
      if (options.question.name !== "enlaceActividad") return;
      options.htmlElement.querySelector("a")?.addEventListener("click", () => {
        if (inicio === null) inicio = Date.now();
      });
    });

    // "Ya terminé" no funciona hasta que haya abierto la página externa
    modelo.onCompleting.add((sender, options) => {
      if (inicio === null) {
        options.allow = false;
        sender.notify("Primero abre la actividad con el botón.", "error");
      }
    });

    // Al presionar "Ya terminé", se detiene el temporizador
    modelo.onComplete.add(() => {
      // Minutos con 1 decimal (ej.: 3.5 = 3 minutos y 30 segundos)
      const ms = Date.now() - (inicio ?? Date.now());
      const minutos = Math.round(ms / 60000 * 10) / 10;
      onComplete?.(minutos);
    });
    return modelo;
  });

  return <Survey model={survey} />;
}
