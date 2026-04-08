-- Migration to remove location_id and meeting_url requirements from service listings
-- Keeps the database schema intact but removes the validation trigger constraints

-- Update the validation function to remove location_id and meeting_url requirements
CREATE OR REPLACE FUNCTION public.validate_listing_type_constraints()
RETURNS TRIGGER AS $$
BEGIN
  -- Validate digital listing requirements
  IF NEW.listing_type = 'digital' THEN
    IF NEW.digital_file_url IS NULL OR NEW.digital_file_type IS NULL THEN
      RAISE EXCEPTION 'Digital listings must have digital_file_url and digital_file_type';
    END IF;
    -- Clear irrelevant fields for digital products
    NEW.stock := NULL;
    NEW.weight := NULL;
    NEW.shipping_required := false;
    NEW.is_online := NULL;
    NEW.booking_duration_minutes := NULL;
    NEW.location_id := NULL;
    NEW.meeting_url := NULL;
  END IF;
  
  -- Validate physical listing requirements
  IF NEW.listing_type = 'physical' THEN
    IF NEW.stock IS NULL THEN
      RAISE EXCEPTION 'Physical listings must have stock quantity';
    END IF;
    -- Clear irrelevant fields for physical products
    NEW.digital_file_url := NULL;
    NEW.digital_file_size := NULL;
    NEW.digital_file_type := NULL;
    NEW.download_limit := NULL;
    NEW.is_online := NULL;
    NEW.booking_duration_minutes := NULL;
    NEW.meeting_url := NULL;
  END IF;
  
  -- Validate service listing requirements
  IF NEW.listing_type = 'service' THEN
    IF NEW.booking_duration_minutes IS NULL THEN
      RAISE EXCEPTION 'Service listings must have booking_duration_minutes';
    END IF;
    
    -- REMOVED: Online/offline service validation for location_id and meeting_url
    -- These fields are now optional and can be set by the application layer
    -- but are no longer enforced at the database level
    
    -- Clear irrelevant fields for services
    NEW.digital_file_url := NULL;
    NEW.digital_file_size := NULL;
    NEW.digital_file_type := NULL;
    NEW.download_limit := NULL;
    NEW.stock := NULL;
    NEW.weight := NULL;
    NEW.shipping_required := false;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add a comment explaining the change
COMMENT ON FUNCTION public.validate_listing_type_constraints() IS 'Validates listing type constraints. Updated to remove location_id and meeting_url requirements for services. These fields remain in schema but are optional.';
