
-- Fix refunds INSERT: ensure order belongs to the user
DROP POLICY IF EXISTS "refunds self insert" ON public.refunds;
CREATE POLICY "refunds self insert"
ON public.refunds
FOR INSERT
TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND EXISTS (
    SELECT 1 FROM public.orders o
    WHERE o.id = refunds.order_id
      AND o.user_id = auth.uid()
  )
);

-- Fix support_replies INSERT: prevent is_staff escalation
DROP POLICY IF EXISTS "sr insert" ON public.support_replies;
CREATE POLICY "sr insert"
ON public.support_replies
FOR INSERT
TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND EXISTS (
    SELECT 1 FROM public.support_tickets t
    WHERE t.id = support_replies.ticket_id
      AND (
        t.user_id = auth.uid()
        OR app_private.has_role(auth.uid(), 'admin'::app_role)
        OR app_private.has_role(auth.uid(), 'moderator'::app_role)
      )
  )
  AND (
    is_staff = false
    OR app_private.has_role(auth.uid(), 'admin'::app_role)
    OR app_private.has_role(auth.uid(), 'moderator'::app_role)
  )
);
