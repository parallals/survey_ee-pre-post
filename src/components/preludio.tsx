import { useState } from "react";
import { Model } from "survey-core";
import { Survey } from "survey-react-ui";
import "survey-core/survey-core.css";
import "survey-core/i18n/spanish";
import { MonochromeDark } from "survey-core/themes";
// Las preguntas están en este archivo JSON: edítalas ahí
import surveyJson from "../encuestas/preludio.json";

type Props = {
  onComplete?: (datos: Record<string, unknown>) => void;
};

export default function PreludioComponent({ onComplete }: Props) {
  // El modelo, el tema y el evento se configuran una sola vez
  const [survey] = useState(() => {
    const modelo = new Model(surveyJson);
    modelo.applyTheme(MonochromeDark);
    modelo.onComplete.add((sender) => onComplete?.(sender.data));
    return modelo;
  });
  return <Survey model={survey} />;
}
