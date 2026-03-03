/*
  # Create Service Records Table

  1. New Tables
    - `service_records`
      - `id` (uuid, primary key)
      - `customer_id` (uuid, foreign key to customers)
      - `cleaner_id` (uuid, foreign key to staff)
      - `date` (date) - service date
      - `status` (text) - cleaned/skipped/inside_clean/deep_clean
      - `skip_reason` (text, nullable) - reason if skipped
      - `photo_before_url` (text, nullable)
      - `photo_after_url` (text, nullable)
      - `created_at` (timestamptz)
      - `synced_at` (timestamptz, nullable) - for offline sync tracking
    
  2. Security
    - Enable RLS on `service_records` table
    - Customers can read their own records
    - Cleaners can read and create records for their assignments
    - Admins have full access
    
  3. Indexes
    - Index on customer_id, date for efficient queries
    - Index on cleaner_id for staff reports
*/

CREATE TABLE IF NOT EXISTS service_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  cleaner_id uuid REFERENCES staff(id) ON DELETE SET NULL,
  date date NOT NULL DEFAULT CURRENT_DATE,
  status text NOT NULL CHECK (status IN ('cleaned', 'skipped', 'inside_clean', 'deep_clean', 'pending')),
  skip_reason text,
  photo_before_url text,
  photo_after_url text,
  created_at timestamptz DEFAULT now(),
  synced_at timestamptz,
  UNIQUE(customer_id, date)
);

ALTER TABLE service_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Customers can read own service records"
  ON service_records
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM customers
      WHERE customers.id = service_records.customer_id
      AND customers.user_id = auth.uid()
    )
  );

CREATE POLICY "Cleaners can read assigned records"
  ON service_records
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM staff
      WHERE staff.id = service_records.cleaner_id
      AND staff.user_id = auth.uid()
    )
  );

CREATE POLICY "Cleaners can create service records"
  ON service_records
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM staff
      WHERE staff.id = service_records.cleaner_id
      AND staff.user_id = auth.uid()
      AND staff.is_active = true
    )
  );

CREATE POLICY "Cleaners can update their records"
  ON service_records
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM staff
      WHERE staff.id = service_records.cleaner_id
      AND staff.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM staff
      WHERE staff.id = service_records.cleaner_id
      AND staff.user_id = auth.uid()
    )
  );

CREATE POLICY "Admins have full access to service records"
  ON service_records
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

CREATE INDEX IF NOT EXISTS idx_service_records_customer_date ON service_records(customer_id, date);
CREATE INDEX IF NOT EXISTS idx_service_records_cleaner ON service_records(cleaner_id);
CREATE INDEX IF NOT EXISTS idx_service_records_date ON service_records(date);
CREATE INDEX IF NOT EXISTS idx_service_records_status ON service_records(status);