-- Migration: 067_create_delivery_addresses.sql
-- Description: Create delivery addresses table for user address management

-- Create delivery addresses table (extending existing addresses table functionality)
-- Check if addresses table exists, if not create it
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'addresses') THEN
        CREATE TABLE public.addresses (
            id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
            user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
            address_type VARCHAR(20) DEFAULT 'home' CHECK (address_type IN ('home', 'work', 'other')) NOT NULL,
            address_line_1 TEXT NOT NULL,
            address_line_2 TEXT,
            city TEXT NOT NULL,
            state TEXT NOT NULL,
            postal_code TEXT NOT NULL,
            country TEXT NOT NULL DEFAULT 'IN',
            is_default BOOLEAN DEFAULT false NOT NULL,
            created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
            updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
        );

        -- Create indexes
        CREATE INDEX idx_addresses_user_id ON public.addresses(user_id);
        CREATE INDEX idx_addresses_is_default ON public.addresses(is_default);
        CREATE INDEX idx_addresses_created_at ON public.addresses(created_at);

        -- Enable RLS
        ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;

        -- Create RLS policies
        CREATE POLICY "Users can view own addresses" ON public.addresses
            FOR SELECT USING (auth.uid() = user_id);

        CREATE POLICY "Users can insert own addresses" ON public.addresses
            FOR INSERT WITH CHECK (auth.uid() = user_id);

        CREATE POLICY "Users can update own addresses" ON public.addresses
            FOR UPDATE USING (auth.uid() = user_id);

        CREATE POLICY "Users can delete own addresses" ON public.addresses
            FOR DELETE USING (auth.uid() = user_id);

        -- Create trigger for updated_at
        CREATE TRIGGER trigger_addresses_updated_at
            BEFORE UPDATE ON public.addresses
            FOR EACH ROW
            EXECUTE FUNCTION public.handle_updated_at();

        -- Grant permissions
        GRANT ALL ON public.addresses TO authenticated;

        -- Add comments
        COMMENT ON TABLE public.addresses IS 'User delivery addresses';
        COMMENT ON COLUMN public.addresses.address_type IS 'Type of address: home, work, other';
        COMMENT ON COLUMN public.addresses.is_default IS 'Whether this is the default delivery address';
    END IF;
END $$;