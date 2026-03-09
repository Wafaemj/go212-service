
CREATE TABLE public.event_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  icon text NOT NULL DEFAULT 'tag',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.event_categories ENABLE ROW LEVEL SECURITY;

-- Anyone can read categories
CREATE POLICY "Anyone can read categories"
ON public.event_categories
FOR SELECT
TO anon, authenticated
USING (true);

-- Admins can manage categories
CREATE POLICY "Admins can manage categories"
ON public.event_categories
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Seed with existing categories
INSERT INTO public.event_categories (name, icon, sort_order) VALUES
  ('Concert', 'music', 1),
  ('Festival', 'party-popper', 2),
  ('Conférence', 'mic-2', 3),
  ('Sport', 'trophy', 4),
  ('Formation', 'graduation-cap', 5);
