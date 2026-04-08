-- Create addresses table
-- This table stores user addresses for shipping, billing, and personal use

CREATE TABLE public.addresses (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  
  -- Address information
  address_line_1 TEXT NOT NULL,
  address_line_2 TEXT,
  city VARCHAR(100) NOT NULL,
  state VARCHAR(100) NOT NULL,
  postal_code VARCHAR(20) NOT NULL,
  country VARCHAR(100) DEFAULT 'India' NOT NULL,
  
  -- Address type and status
  address_type VARCHAR(20) DEFAULT 'home' CHECK (address_type IN ('home', 'work', 'shipping', 'billing', 'business')) NOT NULL,
  is_default BOOLEAN DEFAULT false NOT NULL,
  
  -- Address label for easy identification
  address_label VARCHAR(50),
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Create indexes for addresses table
CREATE INDEX idx_addresses_user_id ON public.addresses(user_id);
CREATE INDEX idx_addresses_is_default ON public.addresses(is_default);
CREATE INDEX idx_addresses_address_type ON public.addresses(address_type);
CREATE INDEX idx_addresses_country ON public.addresses(country);
CREATE INDEX idx_addresses_city ON public.addresses(city);

-- Enable Row Level Security (RLS)
ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for addresses
CREATE POLICY "Users can view own addresses" ON public.addresses
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can insert own addresses" ON public.addresses
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own addresses" ON public.addresses
  FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "Users can delete own addresses" ON public.addresses
  FOR DELETE USING (user_id = auth.uid());

-- Admin can view all addresses
CREATE POLICY "Admin can view all addresses" ON public.addresses
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role = 'A'
    )
  );

-- Admin can update all addresses
CREATE POLICY "Admin can update all addresses" ON public.addresses
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role = 'A'
    )
  );

-- Function to handle updated_at timestamp for addresses
CREATE OR REPLACE FUNCTION public.handle_addresses_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for addresses updated_at
CREATE TRIGGER handle_addresses_updated_at
  BEFORE UPDATE ON public.addresses
  FOR EACH ROW EXECUTE FUNCTION public.handle_addresses_updated_at();

-- Function to ensure only one default address per type per user
CREATE OR REPLACE FUNCTION public.handle_default_address()
RETURNS trigger AS $$
BEGIN
  -- If setting this address as default, unset all other defaults of same type for this user
  IF NEW.is_default = true THEN
    UPDATE public.addresses 
    SET is_default = false 
    WHERE user_id = NEW.user_id 
      AND address_type = NEW.address_type 
      AND id != NEW.id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- RPC function to get user addresses
CREATE OR REPLACE FUNCTION public.get_user_addresses(target_user_id UUID DEFAULT NULL)
RETURNS TABLE (
  id UUID,
  user_id UUID,
  address_line_1 TEXT,
  address_line_2 TEXT,
  city VARCHAR(100),
  state VARCHAR(100),
  postal_code VARCHAR(20),
  country VARCHAR(100),
  address_type VARCHAR(20),
  is_default BOOLEAN,
  address_label VARCHAR(50),
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  requesting_user_id UUID;
  is_admin BOOLEAN := false;
BEGIN
  -- Get the requesting user's ID
  requesting_user_id := auth.uid();
  
  -- Check if user is authenticated
  IF requesting_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  
  -- Check if requesting user is admin
  SELECT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE profiles.id = requesting_user_id AND role = 'A'
  ) INTO is_admin;
  
  -- If no target_user_id provided, use requesting user's ID
  IF target_user_id IS NULL THEN
    target_user_id := requesting_user_id;
  END IF;
  
  -- Authorization check: users can only get their own addresses unless they're admin
  IF target_user_id != requesting_user_id AND NOT is_admin THEN
    RAISE EXCEPTION 'Access denied: You can only view your own addresses';
  END IF;
  
  -- Return addresses for the target user
  RETURN QUERY
  SELECT 
    a.id,
    a.user_id,
    a.address_line_1,
    a.address_line_2,
    a.city,
    a.state,
    a.postal_code,
    a.country,
    a.address_type,
    a.is_default,
    a.address_label,
    a.created_at,
    a.updated_at
  FROM public.addresses a
  WHERE a.user_id = target_user_id
  ORDER BY a.is_default DESC, a.created_at DESC;
END;
$$;

-- RPC function to delete address
CREATE OR REPLACE FUNCTION public.delete_address(address_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  requesting_user_id UUID;
  address_owner_id UUID;
  is_admin BOOLEAN := false;
  deleted_count INTEGER;
BEGIN
  -- Get the requesting user's ID
  requesting_user_id := auth.uid();
  
  -- Check if user is authenticated
  IF requesting_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  
  -- Check if requesting user is admin
  SELECT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE profiles.id = requesting_user_id AND role = 'A'
  ) INTO is_admin;
  
  -- Get address owner
  SELECT user_id INTO address_owner_id
  FROM public.addresses
  WHERE id = address_id;
  
  -- Check if address exists
  IF address_owner_id IS NULL THEN
    RETURN json_build_object(
      'success', false,
      'message', 'Address not found'
    );
  END IF;
  
  -- Authorization check: users can only delete their own addresses unless they're admin
  IF address_owner_id != requesting_user_id AND NOT is_admin THEN
    RAISE EXCEPTION 'Access denied: You can only delete your own addresses';
  END IF;
  
  -- Delete the address
  DELETE FROM public.addresses 
  WHERE id = address_id;
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  
  -- Return success response
  IF deleted_count > 0 THEN
    RETURN json_build_object(
      'success', true,
      'message', 'Address deleted successfully'
    );
  ELSE
    RETURN json_build_object(
      'success', false,
      'message', 'Failed to delete address'
    );
  END IF;
END;
$$;

-- RPC function to get addresses by type
CREATE OR REPLACE FUNCTION public.get_addresses_by_type(
  target_user_id UUID DEFAULT NULL,
  address_type_filter VARCHAR(20) DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  user_id UUID,
  address_line_1 TEXT,
  address_line_2 TEXT,
  city VARCHAR(100),
  state VARCHAR(100),
  postal_code VARCHAR(20),
  country VARCHAR(100),
  address_type VARCHAR(20),
  is_default BOOLEAN,
  address_label VARCHAR(50),
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  requesting_user_id UUID;
  is_admin BOOLEAN := false;
BEGIN
  -- Get the requesting user's ID
  requesting_user_id := auth.uid();
  
  -- Check if user is authenticated
  IF requesting_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  
  -- Check if requesting user is admin
  SELECT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE profiles.id = requesting_user_id AND role = 'A'
  ) INTO is_admin;
  
  -- If no target_user_id provided, use requesting user's ID
  IF target_user_id IS NULL THEN
    target_user_id := requesting_user_id;
  END IF;
  
  -- Authorization check
  IF target_user_id != requesting_user_id AND NOT is_admin THEN
    RAISE EXCEPTION 'Access denied: You can only view your own addresses';
  END IF;
  
  -- Return addresses with optional type filtering
  RETURN QUERY
  SELECT 
    a.id,
    a.user_id,
    a.address_line_1,
    a.address_line_2,
    a.city,
    a.state,
    a.postal_code,
    a.country,
    a.address_type,
    a.is_default,
    a.address_label,
    a.created_at,
    a.updated_at
  FROM public.addresses a
  WHERE a.user_id = target_user_id
    AND (address_type_filter IS NULL OR a.address_type = address_type_filter)
  ORDER BY a.is_default DESC, a.created_at DESC;
END;
$$;

-- RPC function to set default address
CREATE OR REPLACE FUNCTION public.set_default_address(address_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  requesting_user_id UUID;
  address_owner_id UUID;
  address_type_val VARCHAR(20);
  is_admin BOOLEAN := false;
  updated_count INTEGER;
BEGIN
  -- Get the requesting user's ID
  requesting_user_id := auth.uid();
  
  -- Check if user is authenticated
  IF requesting_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  
  -- Check if requesting user is admin
  SELECT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE profiles.id = requesting_user_id AND role = 'A'
  ) INTO is_admin;
  
  -- Get address owner and type
  SELECT user_id, address_type INTO address_owner_id, address_type_val
  FROM public.addresses
  WHERE id = address_id;
  
  -- Check if address exists
  IF address_owner_id IS NULL THEN
    RETURN json_build_object(
      'success', false,
      'message', 'Address not found'
    );
  END IF;
  
  -- Authorization check
  IF address_owner_id != requesting_user_id AND NOT is_admin THEN
    RAISE EXCEPTION 'Access denied: You can only modify your own addresses';
  END IF;
  
  -- Update the address to be default (trigger will handle unsetting others)
  UPDATE public.addresses 
  SET is_default = true 
  WHERE id = address_id;
  
  GET DIAGNOSTICS updated_count = ROW_COUNT;
  
  -- Return success response
  IF updated_count > 0 THEN
    RETURN json_build_object(
      'success', true,
      'message', 'Default address updated successfully'
    );
  ELSE
    RETURN json_build_object(
      'success', false,
      'message', 'Failed to update default address'
    );
  END IF;
END;
$$;

-- Grant execute permissions on the RPC functions
GRANT EXECUTE ON FUNCTION public.get_user_addresses(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_address(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_addresses_by_type(UUID, VARCHAR) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_default_address(UUID) TO authenticated;

-- Trigger to handle default address logic
CREATE TRIGGER handle_default_address_trigger
  BEFORE INSERT OR UPDATE ON public.addresses
  FOR EACH ROW EXECUTE FUNCTION public.handle_default_address();

-- Grant permissions
GRANT ALL ON public.addresses TO authenticated;
GRANT USAGE ON SCHEMA public TO authenticated;
