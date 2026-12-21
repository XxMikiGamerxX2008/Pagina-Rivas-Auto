-- ============================================================================
-- 002_admin_user.sql — Cuenta de administrador de la demo (supuesto S1)
--   Email: admin@eskina.local   Usuario en el panel: admin   Password: 123456
--
-- SOLO para proyectos de desarrollo / preview. NUNCA ejecutar en producción:
-- ahí la cuenta se crea a mano en Authentication → Users con una clave robusta.
--
-- Idempotente: si el email ya existe, no hace nada. Los campos de token van
-- como cadena vacía porque GoTrue los escanea como string (un NULL hace fallar
-- el login con "Database error querying schema").
-- ============================================================================

do $$
declare uid uuid := '00000000-0000-4000-8000-000000000001'::uuid;
begin
  if not exists (select 1 from auth.users where email = 'admin@eskina.local') then
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
      is_super_admin, created_at, updated_at, last_sign_in_at,
      confirmation_token, recovery_token, email_change_token_new, email_change,
      email_change_token_current, phone_change, phone_change_token, reauthentication_token
    ) values (
      '00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated',
      'admin@eskina.local', crypt('123456', gen_salt('bf', 10)),
      now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
      false, now(), now(), now(),
      '', '', '', '', '', '', '', ''
    );

    insert into auth.identities (
      provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at
    ) values (
      'admin@eskina.local', uid,
      jsonb_build_object('sub', uid::text, 'email', 'admin@eskina.local', 'email_verified', true),
      'email', now(), now(), now()
    );
  end if;
end $$;

select u.email, u.email_confirmed_at is not null as confirmado, i.provider
from auth.users u
left join auth.identities i on i.user_id = u.id
where u.email = 'admin@eskina.local';
