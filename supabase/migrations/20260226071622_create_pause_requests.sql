/*
  # Create Pause Requests Table

  1. New Tables
    - `pause_requests`
      - `id` (uuid, primary key)
      - `customer_id` (uuid, foreign key to customers)
      - `start_date` (date)
      - `end_date` (date)
      - `reason` (text)
      - `status` (text) - pending/approved/rejected
      - `approved_by_admin` (uuid, nullable, foreign key to users)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
  2. Security
    - Enable RLS on `pause_requests` table
    - Customers can read and create their own pause requests
    - Admins can read all and update status
*/

CREATE TABLE IF NOT EXISTS pause_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  start_date date NOT NULL,
  end_date date NOT NULL,
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'approved' CHECK (status IN ('pending', 'approved', 'rejected')),
  approved_by_admin uuid REFERENCES users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CHECK (end_date >= start_date)
);

ALTER TABLE pause_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Customers can read own pause requests"
  ON pause_requests
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM customers
      WHERE customers.id = pause_requests.customer_id
      AND customers.user_id = auth.uid()
    )
  );

CREATE POLICY "Customers can create pause requests"
  ON pause_requests
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM customers
      WHERE customers.id = pause_requests.customer_id
      AND customers.user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can read all pause requests"
  ON pause_requests
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Admins can update pause requests"
  ON pause_requests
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

CREATE INDEX IF NOT EXISTS idx_pause_requests_customer ON pause_requests(customer_id);
CREATE INDEX IF NOT EXISTS idx_pause_requests_dates ON pause_requests(start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_pause_requests_status ON pause_requests(status);