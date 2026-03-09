
-- Create event_ticket_tiers table
CREATE TABLE public.event_ticket_tiers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  price NUMERIC NOT NULL DEFAULT 0,
  quantity INTEGER NOT NULL DEFAULT 50,
  sold_count INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.event_ticket_tiers ENABLE ROW LEVEL SECURITY;

-- Anyone can read tiers for published events
CREATE POLICY "Anyone can read tiers for published events"
  ON public.event_ticket_tiers
  FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM public.events WHERE id = event_id AND is_published = true)
  );

-- Admins can manage tiers
CREATE POLICY "Admins can manage tiers"
  ON public.event_ticket_tiers
  FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Add tier_id to event_bookings (nullable for backward compat)
ALTER TABLE public.event_bookings ADD COLUMN tier_id UUID REFERENCES public.event_ticket_tiers(id);

-- Add tier_id to tickets table
ALTER TABLE public.tickets ADD COLUMN tier_id UUID REFERENCES public.event_ticket_tiers(id);
