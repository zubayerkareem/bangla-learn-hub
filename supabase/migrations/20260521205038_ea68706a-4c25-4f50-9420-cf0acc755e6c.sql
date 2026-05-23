
-- Tighten orders insert
DROP POLICY IF EXISTS "orders self insert" ON public.orders;
CREATE POLICY "orders self insert" ON public.orders
FOR INSERT TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND status = 'pending'::order_status
  AND paid_at IS NULL
  AND payment_ref IS NULL
  AND payment_provider IS NULL
);

-- Tighten order_items insert: enforce unit_price = course effective price, quantity >= 1
DROP POLICY IF EXISTS "oi self insert" ON public.order_items;
CREATE POLICY "oi self insert" ON public.order_items
FOR INSERT TO authenticated
WITH CHECK (
  quantity >= 1
  AND EXISTS (
    SELECT 1 FROM public.orders o
    WHERE o.id = order_items.order_id
      AND o.user_id = auth.uid()
      AND o.status = 'pending'::order_status
  )
  AND EXISTS (
    SELECT 1 FROM public.courses c
    WHERE c.id = order_items.course_id
      AND c.status = 'published'::course_status
      AND order_items.unit_price = COALESCE(c.sale_price, c.price, 0)
  )
);

-- Restrict profile reads
DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;

CREATE POLICY "Authenticated users can view profiles" ON public.profiles
FOR SELECT TO authenticated
USING (true);

CREATE POLICY "Public can view instructor profiles" ON public.profiles
FOR SELECT TO anon
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = profiles.user_id
      AND ur.role = 'instructor'::app_role
  )
);
