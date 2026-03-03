/*
  Make mobile nullable to support email/password auth users who have no phone number.
  NULL values are not subject to the UNIQUE constraint in PostgreSQL, so multiple
  email-only users can coexist without collision.
*/

ALTER TABLE users ALTER COLUMN mobile DROP NOT NULL;
