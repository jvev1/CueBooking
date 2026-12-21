-- Iteración 17: suscripciones push
-- Cada fila es la suscripción Web Push de un dispositivo de un usuario. La lee la Edge Function
-- notificar-propuesta (con la clave de servicio) para avisar al organizador de las propuestas nuevas.

create table public.push_suscripciones (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.perfiles (id) on delete cascade,
  endpoint   text not null unique,
  p256dh     text not null,
  auth       text not null,
  creado_en  timestamptz not null default now()
);

create index push_suscripciones_user_id_idx on public.push_suscripciones (user_id);

-- Control de acceso (RLS): cada usuario solo ve, crea, modifica y borra sus suscripciones
alter table public.push_suscripciones enable row level security;

create policy "Cada usuario ve sus suscripciones"
  on public.push_suscripciones for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Cada usuario crea sus suscripciones"
  on public.push_suscripciones for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Cada usuario modifica sus suscripciones"
  on public.push_suscripciones for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Cada usuario borra sus suscripciones"
  on public.push_suscripciones for delete
  to authenticated
  using (auth.uid() = user_id);

-- Si otro usuario inicia sesión en el mismo dispositivo, la suscripción (mismo endpoint) pasa a ser suya.
-- Con RLS no puede modificar una fila ajena, así que lo hace esta función, que se ejecuta con los
-- permisos del propietario y siempre guarda la suscripción a nombre del usuario que la llama.
create function public.guardar_suscripcion(p_endpoint text, p_p256dh text, p_auth text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión';
  end if;

  insert into public.push_suscripciones (user_id, endpoint, p256dh, auth)
  values (auth.uid(), p_endpoint, p_p256dh, p_auth)
  on conflict (endpoint) do update
    set user_id = excluded.user_id,
        p256dh = excluded.p256dh,
        auth = excluded.auth;
end;
$$;

revoke all on function public.guardar_suscripcion(text, text, text) from public, anon;
grant execute on function public.guardar_suscripcion(text, text, text) to authenticated;
