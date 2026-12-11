-- ================================================================
-- Club Hunk Cartagena · Permisos de tabla para la API (PostgREST)
-- Los proyectos nuevos de Supabase ya no dan GRANT automático a anon/authenticated
-- sobre las tablas de public. Sin esto, todo select falla con "permission denied"
-- aunque existan políticas RLS. Las políticas RLS siguen decidiendo QUÉ filas.
-- Idempotente: se puede correr varias veces.
-- ================================================================
grant usage on schema public to anon, authenticated;

grant select, insert, update, delete on
  public.miembros, public.motos, public.contactos_emergencia, public.salud_emergencia,
  public.rodadas, public.rodada_asistentes, public.insignias, public.miembro_insignias,
  public.emprendimientos
  to authenticated;
grant select on public.cambios_estado, public.auditoria_accesos to authenticated;

-- Lectura pública (las políticas RLS limitan a lo publicable)
grant select on public.rodadas, public.rodada_asistentes, public.insignias, public.emprendimientos to anon;
grant select on public.v_rodadas to anon, authenticated;
