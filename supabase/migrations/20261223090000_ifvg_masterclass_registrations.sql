-- IFVG Masterclass (2 Jan 2027) registrations. Visitors can only add a row; reading and deleting are admin-only.
-- Safe to run more than once.

CREATE TABLE IF NOT EXISTS public.masterclass_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL CHECK (char_length(btrim(email)) BETWEEN 3 AND 255),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS masterclass_registrations_email_key
  ON public.masterclass_registrations (lower(btrim(email)));

ALTER TABLE public.masterclass_registrations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can register for the masterclass" ON public.masterclass_registrations;
CREATE POLICY "Anyone can register for the masterclass" ON public.masterclass_registrations
  FOR INSERT TO public WITH CHECK (true);

DROP POLICY IF EXISTS "Admins can read masterclass registrations" ON public.masterclass_registrations;
CREATE POLICY "Admins can read masterclass registrations" ON public.masterclass_registrations
  FOR SELECT TO authenticated USING (public.inner_circle_is_admin());

DROP POLICY IF EXISTS "Admins can delete masterclass registrations" ON public.masterclass_registrations;
CREATE POLICY "Admins can delete masterclass registrations" ON public.masterclass_registrations
  FOR DELETE TO authenticated USING (public.inner_circle_is_admin());

NOTIFY pgrst, 'reload schema';
