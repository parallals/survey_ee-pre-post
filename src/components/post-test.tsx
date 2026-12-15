import { useState } from "react";
import { Model } from "survey-core";
import { Survey } from "survey-react-ui";
import "survey-core/survey-core.css";
import "survey-core/i18n/spanish";
import { MonochromeDark } from "survey-core/themes";
// Las preguntas están en este archivo JSON: edítalas ahí
import surveyJson from "../encuestas/post-test.json";

type Props = {
  onComplete?: (datos: Record<string, unknown>) => void;
};

// Las respuestas se guardan en Supabase desde App.jsx (ver src/lib/supabase.js)
export default function Cuestionario2Component({ onComplete }: Props) {
  const [survey] = useState(() => {
    const modelo = new Model(surveyJson);
    modelo.applyTheme(MonochromeDark);
    // Envía las respuestas + la puntuación que calcula SurveyJS (usa correctAnswer)
    modelo.onComplete.add((sender) => onComplete?.({
      ...sender.data,
      aciertos: sender.getCorrectAnswerCount(),
      total: sender.getQuizQuestionCount()
    }));
    return modelo;
  });
  return <Survey model={survey} />;
}
