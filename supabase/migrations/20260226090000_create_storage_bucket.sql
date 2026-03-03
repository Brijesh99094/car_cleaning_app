-- Create storage bucket for service photos (before/after)
INSERT INTO storage.buckets (id, name, public)
VALUES ('service-photos', 'service-photos', true)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to upload photos
CREATE POLICY "Authenticated users can upload service photos"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'service-photos');

-- Allow public read access to service photos
CREATE POLICY "Service photos are publicly readable"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'service-photos');

-- Allow authenticated users to update photos
CREATE POLICY "Authenticated users can update service photos"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (bucket_id = 'service-photos');
