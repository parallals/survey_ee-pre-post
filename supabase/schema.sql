-- Estructura completa de la base, para crearla desde cero en un proyecto nuevo.
-- Pegar y ejecutar en Supabase: SQL Editor → New query → Run

-- Una fila por cada fase que completa una persona
create table public.respuestas (
  id           bigint generated always as identity primary key,
  creado_en    timestamptz not null default now(),
  participante text not null,                      -- mismo id en todas las fases de una persona
  grupo        text,                               -- "A" o "B"; se sortea al iniciar y va en todas las filas
  fase         text not null check (fase in ('pre', 'post', 'personal')),
  datos        jsonb not null,                     -- respuestas tal como las entrega SurveyJS
  unique (participante, fase)                      -- una fase no se guarda dos veces
);

-- Seguridad: la página (clave pública) solo puede INSERTAR.
-- No puede leer, modificar ni borrar: los datos se ven desde el panel de Supabase.
alter table public.respuestas enable row level security;
create policy "cualquiera puede enviar respuestas"
  on public.respuestas for insert to anon
  with check (true);
grant insert on table public.respuestas to anon;

-- Vista con una fila por participante, para analizar o exportar a CSV
create view public.resultados
with (security_invoker = true) as
select
  participante,
  min(creado_en)                                           as inicio,
  max(grupo)                                               as grupo,
  max(datos::text) filter (where fase = 'personal')::jsonb as personal,
  max(datos::text) filter (where fase = 'pre')::jsonb      as pre,
  max(datos::text) filter (where fase = 'post')::jsonb     as post,
  bool_or(fase = 'post')                                   as completo
from public.respuestas
group by participante;
