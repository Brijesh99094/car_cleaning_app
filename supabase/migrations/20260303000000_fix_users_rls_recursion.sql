/*
  # Fix infinite recursion in users RLS policies

  The "Admins can read all users" and "Users can update own profile" policies
  both query the `users` table from within a `users` policy, causing infinite
  recursion in production.

  Fix: create a SECURITY DEFINER function that reads the current user's role
  directly (bypassing RLS), then rewrite the two recursive policies to use it.
*/

-- Helper function: reads current user's role without triggering RLS
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS text
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT role FROM public.users WHERE id = auth.uid();
$$;

-- Recreate the two recursive policies
DROP POLICY IF EXISTS "Admins can read all users" ON users;
DROP POLICY IF EXISTS "Users can update own profile" ON users;

CREATE POLICY "Admins can read all users"
  ON users
  FOR SELECT
  TO authenticated
  USING (get_my_role() = 'admin');

CREATE POLICY "Users can update own profile"
  ON users
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id AND role = get_my_role());
