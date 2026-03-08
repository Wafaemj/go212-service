
-- Drop restrictive SELECT policy on events and recreate as permissive
DROP POLICY IF EXISTS "Anyone can read published events" ON public.events;
CREATE POLICY "Anyone can read published events"
  ON public.events
  FOR SELECT
  TO anon, authenticated
  USING (is_published = true);

-- Drop restrictive INSERT policy on event_bookings and recreate as permissive
DROP POLICY IF EXISTS "Anyone can create bookings" ON public.event_bookings;
CREATE POLICY "Anyone can create bookings"
  ON public.event_bookings
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);
