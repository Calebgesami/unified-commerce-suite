
-- Fix overly permissive payments UPDATE policy
-- Edge functions use service role which bypasses RLS, so we don't need USING(true)
DROP POLICY "Service can update payments" ON public.payments;
DROP POLICY "Service can insert payments" ON public.payments;

-- Payments should only be inserted/updated by edge functions (service role bypasses RLS)
-- or by admins via the existing admin policy
