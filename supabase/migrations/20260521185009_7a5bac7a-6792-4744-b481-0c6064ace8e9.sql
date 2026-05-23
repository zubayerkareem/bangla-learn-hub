CREATE SCHEMA IF NOT EXISTS app_private;

CREATE OR REPLACE FUNCTION app_private.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    auth.uid() = _user_id
    AND EXISTS (
      SELECT 1
      FROM public.user_roles
      WHERE user_id = _user_id
        AND role = _role
    ),
    false
  )
$$;

CREATE OR REPLACE FUNCTION app_private.owns_course(_user_id uuid, _course_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    auth.uid() = _user_id
    AND EXISTS (
      SELECT 1
      FROM public.courses
      WHERE id = _course_id
        AND instructor_id = _user_id
    ),
    false
  )
$$;

CREATE OR REPLACE FUNCTION app_private.is_enrolled(_user_id uuid, _course_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    auth.uid() = _user_id
    AND EXISTS (
      SELECT 1
      FROM public.enrollments
      WHERE user_id = _user_id
        AND course_id = _course_id
    ),
    false
  )
$$;

GRANT USAGE ON SCHEMA app_private TO anon, authenticated;
GRANT EXECUTE ON FUNCTION app_private.has_role(uuid, public.app_role) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION app_private.owns_course(uuid, uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION app_private.is_enrolled(uuid, uuid) TO anon, authenticated;

DO $$
DECLARE
  p record;
  new_qual text;
  new_check text;
  roles_sql text;
  create_sql text;
BEGIN
  FOR p IN
    SELECT *
    FROM pg_policies
    WHERE schemaname = 'public'
      AND (
        qual LIKE '%has_role%' OR qual LIKE '%owns_course%' OR qual LIKE '%is_enrolled%'
        OR with_check LIKE '%has_role%' OR with_check LIKE '%owns_course%' OR with_check LIKE '%is_enrolled%'
      )
  LOOP
    new_qual := p.qual;
    new_check := p.with_check;

    IF new_qual IS NOT NULL THEN
      new_qual := replace(new_qual, 'public.has_role(', 'app_private.has_role(');
      new_qual := replace(new_qual, 'public.owns_course(', 'app_private.owns_course(');
      new_qual := replace(new_qual, 'public.is_enrolled(', 'app_private.is_enrolled(');
      new_qual := regexp_replace(new_qual, '(^|[^\.[:alnum:]_])has_role\(', '\1app_private.has_role(', 'g');
      new_qual := regexp_replace(new_qual, '(^|[^\.[:alnum:]_])owns_course\(', '\1app_private.owns_course(', 'g');
      new_qual := regexp_replace(new_qual, '(^|[^\.[:alnum:]_])is_enrolled\(', '\1app_private.is_enrolled(', 'g');
    END IF;

    IF new_check IS NOT NULL THEN
      new_check := replace(new_check, 'public.has_role(', 'app_private.has_role(');
      new_check := replace(new_check, 'public.owns_course(', 'app_private.owns_course(');
      new_check := replace(new_check, 'public.is_enrolled(', 'app_private.is_enrolled(');
      new_check := regexp_replace(new_check, '(^|[^\.[:alnum:]_])has_role\(', '\1app_private.has_role(', 'g');
      new_check := regexp_replace(new_check, '(^|[^\.[:alnum:]_])owns_course\(', '\1app_private.owns_course(', 'g');
      new_check := regexp_replace(new_check, '(^|[^\.[:alnum:]_])is_enrolled\(', '\1app_private.is_enrolled(', 'g');
    END IF;

    SELECT string_agg(format('%I', role_name), ', ')
    INTO roles_sql
    FROM unnest(p.roles) AS role_name;

    EXECUTE format('DROP POLICY %I ON %I.%I', p.policyname, p.schemaname, p.tablename);

    create_sql := format(
      'CREATE POLICY %I ON %I.%I AS %s FOR %s TO %s',
      p.policyname,
      p.schemaname,
      p.tablename,
      p.permissive,
      p.cmd,
      roles_sql
    );

    IF new_qual IS NOT NULL THEN
      create_sql := create_sql || format(' USING (%s)', new_qual);
    END IF;

    IF new_check IS NOT NULL THEN
      create_sql := create_sql || format(' WITH CHECK (%s)', new_check);
    END IF;

    EXECUTE create_sql;
  END LOOP;
END $$;

REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.owns_course(uuid, uuid) FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.is_enrolled(uuid, uuid) FROM public, anon, authenticated;