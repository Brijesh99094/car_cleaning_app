-- Add building field to customers for cleaner assignment routing
ALTER TABLE customers ADD COLUMN IF NOT EXISTS building text NOT NULL DEFAULT '';
