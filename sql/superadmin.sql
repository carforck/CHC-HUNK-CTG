-- =====================================================================
-- Club Hunk Cartagena · Super administrador (idempotente)
-- ---------------------------------------------------------------------
-- La ficha cuyo correo es carforck@gmail.com queda SIEMPRE con rol 'admin'
-- y estado 'oficial'. Se puede correr varias veces en una base ya creada
-- (schema.sql ya incluye este mismo bloque para bases nuevas).
--
-- Seguridad: el correo de la ficha lo puede editar su dueño, así que además
-- se exige que la CUENTA enlazada (auth.users) tenga ese correo y esté
-- confirmada. Nadie se vuelve admin solo con escribir ese correo en su ficha.
--
-- El trigger se llama "miembros_zz_superadmin" para que corra DESPUÉS de
-- miembros_antes_insertar / miembros_antes_actualizar (Postgres los ejecuta
-- en orden alfabético), así que esas reglas no lo bloquean ni lo deshacen.
-- =====================================================================

create or replace function public.es_correo_superadmin(p_usuario uuid, p_correo text) returns boolean
language sql stable security definer set search_path = public, auth as $$
  select lower(trim(coalesce(p_correo, ''))) = 'carforck@gmail.com'
     and exists (select 1 from auth.users u
                  where u.id = p_usuario
                    and lower(u.email) = 'carforck@gmail.com'
                    and u.email_confirmed_at is not null);
$$;
revoke all on function public.es_correo_superadmin(uuid, text) from public, anon, authenticated;

create or replace function public.miembros_superadmin() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.es_correo_superadmin(new.usuario_id, new.correo) then
    new.rol    := 'admin';
    new.estado := 'oficial';
    if new.fecha_ingreso is null then
      new.fecha_ingreso := current_date;
    end if;
    -- miembros_antes_actualizar ya corrió: registra aquí el cambio de estado forzado.
    if tg_op = 'UPDATE' and old.estado is distinct from new.estado then
      insert into public.cambios_estado (miembro_id, de, a, nota, por)
      values (old.id, old.estado, new.estado, 'Super administrador (automático)', null);
    end if;
  end if;
  return new;
end $$;

drop trigger if exists miembros_zz_superadmin on public.miembros;
create trigger miembros_zz_superadmin before insert or update on public.miembros
  for each row execute function public.miembros_superadmin();

-- Si la ficha ya existe: forzar ahora (el UPDATE dispara el trigger; desde el
-- SQL Editor auth.uid() es null, así que las reglas de miembros lo permiten).
update public.miembros
   set rol = 'admin', estado = 'oficial'
 where lower(correo) = 'carforck@gmail.com'
   and public.es_correo_superadmin(usuario_id, correo)
   and (rol is distinct from 'admin' or estado is distinct from 'oficial');
