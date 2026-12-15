-- Tabla de comparación pre-test vs post-test.
-- Pegar y ejecutar en Supabase: SQL Editor → New query → Run. NO borra datos.
-- Después aparece en Table Editor como "comparacion" y "resumen_por_grupo".

-- Una fila por PERSONA que completó pre y post.
-- Si alguien hizo la encuesta varias veces (mismo correo), se usa solo su PRIMER intento completo.
create or replace view public.comparacion
with (security_invoker = true) as
select distinct on (lower(personal.datos ->> 'correo'))
  pre.participante,
  pre.grupo,
  personal.datos ->> 'correo'            as correo,
  (pre.datos  ->> 'aciertos')::int       as aciertos_pre,
  (post.datos ->> 'aciertos')::int       as aciertos_post,
  (post.datos ->> 'aciertos')::int
    - (pre.datos ->> 'aciertos')::int    as diferencia,
  (pre.datos  ->> 'total')::int          as total_preguntas,
  pre.creado_en                          as fecha_pre,
  post.creado_en                         as fecha_post
from public.respuestas pre
join public.respuestas post
  on post.participante = pre.participante and post.fase = 'post'
join public.respuestas personal
  on personal.participante = pre.participante and personal.fase = 'personal'
where pre.fase = 'pre'
order by lower(personal.datos ->> 'correo'), pre.creado_en;

-- Promedios por grupo (A vs B)
create or replace view public.resumen_por_grupo
with (security_invoker = true) as
select
  grupo,
  count(*)                               as personas,
  round(avg(aciertos_pre), 2)            as promedio_pre,
  round(avg(aciertos_post), 2)           as promedio_post,
  round(avg(diferencia), 2)              as promedio_diferencia
from public.comparacion
group by grupo
order by grupo;

-- Intentos repetidos: correos que aparecen en más de un participante
create or replace view public.intentos_repetidos
with (security_invoker = true) as
select
  lower(datos ->> 'correo')              as correo,
  count(*)                               as intentos,
  min(creado_en)                         as primer_intento,
  max(creado_en)                         as ultimo_intento
from public.respuestas
where fase = 'personal'
group by lower(datos ->> 'correo')
having count(*) > 1;
