/*
  # Create Payments and Attendance Tables

  1. New Tables
    - `payments`
      - `id` (uuid, primary key)
      - `customer_id` (uuid, foreign key to customers)
      - `month` (integer) - 1-12
      - `year` (integer)
      - `amount` (numeric)
      - `status` (text) - paid/pending
      - `invoice_url` (text, nullable)
      - `paid_at` (timestamptz, nullable)
      - `created_at` (timestamptz)
      
    - `attendance`
      - `id` (uuid, primary key)
      - `staff_id` (uuid, foreign key to staff)
      - `date` (date)
      - `check_in_time` (timestamptz)
      - `check_out_time` (timestamptz, nullable)
      - `auto_marked` (boolean) - true if auto-marked
      - `created_at` (timestamptz)
    
  2. Security
    - Enable RLS on both tables
    - Customers can read their own payments
    - Staff can read their own attendance
    - Admins have full access to both
*/

CREATE TABLE IF NOT EXISTS payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  month integer NOT NULL CHECK (month >= 1 AND month <= 12),
  year integer NOT NULL,
  amount numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('paid', 'pending')),
  invoice_url text,
  paid_at timestamptz,
  created_at timestamptz DEFAULT now(),
  UNIQUE(customer_id, month, year)
);

ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Customers can read own payments"
  ON payments
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM customers
      WHERE customers.id = payments.customer_id
      AND customers.user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can manage payments"
  ON payments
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

CREATE TABLE IF NOT EXISTS attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id uuid NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
  date date NOT NULL DEFAULT CURRENT_DATE,
  check_in_time timestamptz NOT NULL DEFAULT now(),
  check_out_time timestamptz,
  auto_marked boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  UNIQUE(staff_id, date)
);

ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can read own attendance"
  ON attendance
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM staff
      WHERE staff.id = attendance.staff_id
      AND staff.user_id = auth.uid()
    )
  );

CREATE POLICY "Staff can create own attendance"
  ON attendance
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM staff
      WHERE staff.id = attendance.staff_id
      AND staff.user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can manage attendance"
  ON attendance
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

CREATE INDEX IF NOT EXISTS idx_payments_customer ON payments(customer_id);
CREATE INDEX IF NOT EXISTS idx_payments_month_year ON payments(month, year);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);
CREATE INDEX IF NOT EXISTS idx_attendance_staff ON attendance(staff_id);
CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance(date);