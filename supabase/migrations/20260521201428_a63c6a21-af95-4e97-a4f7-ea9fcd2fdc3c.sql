DO $$
DECLARE
  new_uid uuid := gen_random_uuid();
  admin_email text := 'admin@shikkhapath.app';
  admin_password text := 'ShikkhaAdmin#2026!';
BEGIN
  IF EXISTS (SELECT 1 FROM auth.users WHERE email = admin_email) THEN
    SELECT id INTO new_uid FROM auth.users WHERE email = admin_email;
    UPDATE auth.users
      SET encrypted_password = crypt(admin_password, gen_salt('bf')),
          email_confirmed_at = COALESCE(email_confirmed_at, now()),
          updated_at = now()
      WHERE id = new_uid;
  ELSE
    INSERT INTO auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at, confirmation_token, email_change,
      email_change_token_new, recovery_token
    ) VALUES (
      '00000000-0000-0000-0000-000000000000',
      new_uid, 'authenticated', 'authenticated', admin_email,
      crypt(admin_password, gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"display_name":"Platform Admin"}'::jsonb,
      now(), now(), '', '', '', ''
    );
    INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
    VALUES (gen_random_uuid(), new_uid,
      jsonb_build_object('sub', new_uid::text, 'email', admin_email, 'email_verified', true),
      'email', new_uid::text, now(), now(), now());
  END IF;

  INSERT INTO public.profiles (user_id, display_name)
    VALUES (new_uid, 'Platform Admin')
    ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
    VALUES (new_uid, 'admin'::app_role)
    ON CONFLICT (user_id, role) DO NOTHING;
END $$;