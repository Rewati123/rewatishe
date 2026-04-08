-- Migration: 004_create_triggers.sql
-- Description: Create triggers for automatic profile management
-- Dependencies: 003_create_functions.sql

-- Drop existing triggers if they exist
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP TRIGGER IF EXISTS handle_profiles_updated_at ON public.profiles;
DROP TRIGGER IF EXISTS handle_profile_completion_update ON public.profiles;
DROP TRIGGER IF EXISTS handle_addresses_updated_at ON public.addresses;
DROP TRIGGER IF EXISTS update_profile_completion_on_address_change ON public.addresses;
DROP TRIGGER IF EXISTS log_status_changes ON public.profiles;
DROP TRIGGER IF EXISTS prevent_last_admin_deletion ON public.profiles;

-- Trigger to automatically create profile on user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Trigger to update updated_at on profile changes
CREATE TRIGGER handle_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Trigger to automatically update profile completion percentage
CREATE TRIGGER handle_profile_completion_update
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_profile_completion();

-- Trigger to update updated_at on addresses changes (if addresses table exists)
-- Note: This will only work if addresses table is created in another migration
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'addresses') THEN
    EXECUTE 'CREATE TRIGGER handle_addresses_updated_at
      BEFORE UPDATE ON public.addresses
      FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at()';
  END IF;
END $$;

-- Trigger to update profile completion when addresses change (if addresses table exists)
-- Note: This will only work if addresses table is created in another migration
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'addresses') THEN
    EXECUTE 'CREATE TRIGGER update_profile_completion_on_address_change
      AFTER INSERT OR UPDATE OR DELETE ON public.addresses
      FOR EACH ROW EXECUTE FUNCTION public.update_profile_on_address_change()';
  END IF;
END $$;

-- Trigger to log profile status changes
CREATE TRIGGER log_status_changes
  AFTER UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.log_profile_status_change();

-- Trigger to prevent deletion of admin profiles
CREATE TRIGGER prevent_last_admin_deletion
  BEFORE DELETE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_admin_deletion();

-- Add comments for documentation
COMMENT ON TRIGGER on_auth_user_created ON auth.users IS 'Automatically creates profile when user signs up';
COMMENT ON TRIGGER handle_profiles_updated_at ON public.profiles IS 'Updates timestamp fields on profile changes';
COMMENT ON TRIGGER handle_profile_completion_update ON public.profiles IS 'Recalculates profile completion percentage';
COMMENT ON TRIGGER log_status_changes ON public.profiles IS 'Logs profile status changes for audit trail';
COMMENT ON TRIGGER prevent_last_admin_deletion ON public.profiles IS 'Prevents deletion of the last administrator';