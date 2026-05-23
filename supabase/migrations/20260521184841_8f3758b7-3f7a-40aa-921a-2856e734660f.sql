CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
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

CREATE OR REPLACE FUNCTION public.owns_course(_user_id uuid, _course_id uuid)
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

CREATE OR REPLACE FUNCTION public.is_enrolled(_user_id uuid, _course_id uuid)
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

GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.owns_course(uuid, uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_enrolled(uuid, uuid) TO anon, authenticated;