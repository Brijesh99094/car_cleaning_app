/*
  # Create Customers Table

  1. New Tables
    - `customers`
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key to users)
      - `flat_number` (text)
      - `car_number` (text)
      - `parking_number` (text)
      - `package_id` (uuid, foreign key to packages)
      - `is_active` (boolean)
      - `join_date` (date)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
  2. Security
    - Enable RLS on `customers` table
    - Customers can read their own record
    - Cleaners and admins can read all active customers
    - Only admins can create/update/delete customers
*/

CREATE TABLE IF NOT EXISTS customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  flat_number text NOT NULL,
  car_number text NOT NULL,
  parking_number text NOT NULL,
  package_id uuid NOT NULL REFERENCES packages(id),
  is_active boolean DEFAULT true,
  join_date date DEFAULT CURRENT_DATE,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE customers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Customers can read own record"
  ON customers
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Cleaners can read active customers"
  ON customers
  FOR SELECT
  TO authenticated
  USING (
    is_active = true AND
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid() AND role IN ('cleaner', 'admin')
    )
  );

CREATE POLICY "Admins can manage customers"
  ON customers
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

CREATE POLICY "New customers can insert their profile"
  ON customers
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE INDEX IF NOT EXISTS idx_customers_user_id ON customers(user_id);
CREATE INDEX IF NOT EXISTS idx_customers_flat_number ON customers(flat_number);
CREATE INDEX IF NOT EXISTS idx_customers_is_active ON customers(is_active);