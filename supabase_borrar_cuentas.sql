-- App RSV · Control de Gestión DSP · versión 1.8
-- Permite que el COORDINADOR borre cuentas desde "Cuentas" en la app.
-- Se ejecuta UNA SOLA VEZ en Supabase: SQL Editor → New query → pegar todo → Run.
-- Los registros históricos (puntos fijos, requerimientos, turnos) no se tocan.

create or replace function public.borrar_cuenta(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  -- solo un coordinador activo puede borrar cuentas
  if not exists (
    select 1 from public.perfiles
    where id = auth.uid() and rol = 'coordinador' and activo
  ) then
    raise exception 'Solo el coordinador puede borrar cuentas';
  end if;

  if p_id = auth.uid() then
    raise exception 'No puedes borrar tu propia cuenta';
  end if;

  delete from public.perfiles where id = p_id;
  delete from auth.users where id = p_id;
end;
$$;

revoke all on function public.borrar_cuenta(uuid) from public, anon;
grant execute on function public.borrar_cuenta(uuid) to authenticated;
