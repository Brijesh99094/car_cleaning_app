/*
  # Create upsert_user_profile function

  Client-side upsert into users fails in production because the authenticated
  role cannot always validate the FK against auth.users.

  SECURITY DEFINER runs with postgres privileges (owner), which has full access
  to auth.users, so the FK check always succeeds.
*/

CREATE OR REPLACE FUNCTION public.upsert_user_profile(
  p_name     text,
  p_mobile   text,
  p_role     text,
  p_is_active boolean
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.users (id, name, mobile, role, is_active)
  VALUES (auth.uid(), p_name, p_mobile, p_role, p_is_active)
  ON CONFLICT (id) DO UPDATE SET
    name       = EXCLUDED.name,
    mobile     = EXCLUDED.mobile,
    role       = EXCLUDED.role,
    is_active  = EXCLUDED.is_active,
    updated_at = now();
END;
$$;
