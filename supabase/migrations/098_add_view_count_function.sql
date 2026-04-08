-- =====================================================
-- Function to increment program view count
-- =====================================================
CREATE OR REPLACE FUNCTION increment_program_views(program_id UUID)
RETURNS void AS $$
BEGIN
  UPDATE public.programs
  SET view_count = COALESCE(view_count, 0) + 1
  WHERE id = program_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION increment_program_views(UUID) TO authenticated, anon;

COMMENT ON FUNCTION increment_program_views(UUID) IS 'Increments the view count for a program by 1';
