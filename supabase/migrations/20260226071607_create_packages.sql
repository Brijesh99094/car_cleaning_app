/*
  # Create Packages Table

  1. New Tables
    - `packages`
      - `id` (uuid, primary key)
      - `name` (text) - package name (Daily/Monthly)
      - `description` (text) - package details
      - `price_monthly` (numeric) - monthly price
      - `is_active` (boolean) - package availability
      - `created_at` (timestamptz)
    
  2. Security
    - Enable RLS on `packages` table
    - All authenticated users can read packages
    - Only admins can create/update packages
    
  3. Initial Data
    - Insert default Daily and Monthly packages
*/

CREATE TABLE IF NOT EXISTS packages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  description text NOT NULL DEFAULT '',
  price_monthly numeric NOT NULL DEFAULT 0,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE packages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read active packages"
  ON packages
  FOR SELECT
  TO authenticated
  USING (is_active = true);

CREATE POLICY "Admins can manage packages"
  ON packages
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid() AND role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

INSERT INTO packages (name, description, price_monthly) VALUES
  ('Daily', 'Daily car cleaning service', 1500),
  ('Monthly', 'Monthly car cleaning service with additional benefits', 1500)
ON CONFLICT (name) DO NOTHING;