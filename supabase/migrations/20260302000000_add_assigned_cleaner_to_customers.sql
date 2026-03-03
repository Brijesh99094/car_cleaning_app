/*
  # Add assigned_cleaner_id to customers

  Allows admin to directly assign a specific cleaner to each customer.
  The cleaner's task list will filter by this field.

  1. Changes
    - `customers.assigned_cleaner_id` (uuid, nullable, FK → staff.id)
      ON DELETE SET NULL — if a staff row is deleted, customers become unassigned.

  2. Index
    - idx_customers_assigned_cleaner_id for fast task-list queries
*/

ALTER TABLE customers
  ADD COLUMN IF NOT EXISTS assigned_cleaner_id uuid REFERENCES staff(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_customers_assigned_cleaner_id ON customers(assigned_cleaner_id);
