/*
  # Create App Settings Table

  1. New Tables
    - `app_settings`
      - `id` (uuid, primary key)
      - `upi_qr_code_url` (text, nullable)
      - `owner_name` (text)
      - `business_name` (text)
      - `monthly_rate` (numeric)
      - `owner_mobile` (text)
      - `updated_at` (timestamptz)
    
  2. Security
    - Enable RLS on `app_settings` table
    - All authenticated users can read settings
    - Only admins can update settings
    
  3. Initial Data
    - Insert default settings row
*/

CREATE TABLE IF NOT EXISTS app_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  upi_qr_code_url text,
  owner_name text NOT NULL DEFAULT 'Car Cleaning Service',
  business_name text NOT NULL DEFAULT 'Car Cleaning Service',
  monthly_rate numeric NOT NULL DEFAULT 1500,
  owner_mobile text NOT NULL DEFAULT '',
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE app_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read app settings"
  ON app_settings
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can update app settings"
  ON app_settings
  FOR UPDATE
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

CREATE POLICY "Admins can insert app settings"
  ON app_settings
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

INSERT INTO app_settings (owner_name, business_name, monthly_rate, owner_mobile)
VALUES ('Car Cleaning Service', 'Car Cleaning Service', 1500, '')
ON CONFLICT DO NOTHING;