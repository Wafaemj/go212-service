CREATE POLICY "Staff can read tickets"
ON public.tickets
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'staff'::app_role));