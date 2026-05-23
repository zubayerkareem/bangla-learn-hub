
DROP POLICY IF EXISTS "enrollments self insert" ON public.enrollments;

CREATE POLICY "enrollments self insert" ON public.enrollments
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND (
      -- Free course (no price or zero)
      EXISTS (
        SELECT 1 FROM public.courses c
        WHERE c.id = enrollments.course_id
          AND COALESCE(c.sale_price, c.price, 0) = 0
          AND c.status = 'published'
      )
      -- OR user has a paid order containing this course
      OR EXISTS (
        SELECT 1 FROM public.orders o
        JOIN public.order_items oi ON oi.order_id = o.id
        WHERE o.user_id = auth.uid()
          AND oi.course_id = enrollments.course_id
          AND o.status = 'paid'
      )
      -- OR the user is the course instructor
      OR public.owns_course(auth.uid(), enrollments.course_id)
      -- OR admin
      OR public.has_role(auth.uid(), 'admin')
    )
  );
