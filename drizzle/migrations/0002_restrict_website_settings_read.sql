DROP POLICY IF EXISTS "Anyone can read website settings" ON public.website_settings;
REVOKE SELECT ON public.website_settings FROM anon;
CREATE POLICY "Admins can read website settings"
  ON public.website_settings
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));