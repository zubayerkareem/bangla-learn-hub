
DROP POLICY IF EXISTS "lessons read meta" ON public.lessons;
DROP POLICY IF EXISTS "lessons read enrolled" ON public.lessons;

CREATE POLICY "lessons read enrolled" ON public.lessons
  FOR SELECT
  USING (
    is_free_preview = true
    OR (auth.uid() IS NOT NULL AND public.is_enrolled(auth.uid(), course_id))
    OR (auth.uid() IS NOT NULL AND public.owns_course(auth.uid(), course_id))
    OR (auth.uid() IS NOT NULL AND public.has_role(auth.uid(), 'admin'))
  );
