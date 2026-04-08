# SHEconomy Database Migration Guide

A comprehensive guide for setting up and managing the SHEconomy database schema using Supabase migrations.

## 🏗️ Database Architecture Overview

The SHEconomy platform uses a well-structured PostgreSQL database with the following core components:

### 📋 Core Tables

- **profiles** - Extended user profiles with role-based access
- **addresses** - User address management (shipping, billing, etc.)
- **shops** - Shop profiles for vendors
- **listings** - Marketplace listings (physical, digital, services)
- **listing_images** - Product/service images with display order
- **listing_variations** - Product variations (size, color, etc.)
- **listing_attributes** - Custom attributes and specifications
- **delivery_profiles** - Shipping configurations per shop
- **return_policies** - Return/exchange policies per shop
- **shop_sections** - Shop organization sections

### 🔐 Security Features

- Row Level Security (RLS) policies on all tables
- Role-based access control (Admin, Vendor, User)
- Secure functions with proper permissions

### 🚀 Performance Optimizations

- Strategic indexes for fast queries
- Partial indexes for filtered data
- JSONB fields for flexible metadata storage

---

## 🗂️ Migration Files Structure

```
supabase/migrations/
├── 001_create_addresses_table.sql    # Address management system
├── 002_create_profiles_table.sql     # User profiles and roles
├── 003_create_functions.sql          # Utility functions
├── 004_create_triggers.sql           # Database triggers
├── 005_create_views.sql              # Database views
├── 006_seed_data.sql                 # Initial data seeding
├── 007_create_shops_table.sql   # Shop profiles for vendors
├── 007_create_otp_table.sql          # Phone OTP verification
├── 008_shop_functions.sql        # Shop management functions
├── 009_shop_triggers.sql         # Shop-related triggers
├── 010_fix_shop_validation.sql   # Shop validation fixes
├── 011_create_marketplace_schema.sql # Marketplace listings & products
├── 012_create_marketplace_views.sql  # Marketplace views & functions
└── 013_marketplace_sample_data.sql   # Sample marketplace data (dev only)
```

---

## 📊 Database Schema Details

### 1. Addresses Table (`public.addresses`)

**Purpose**: Manages user addresses for shipping, billing, and personal use.

**Key Features**:

- Multiple address types per user (home, work, shipping, billing)
- Default address management
- Full address validation
- Geographic indexing for location-based features

**Schema**:

```sql
- id (UUID, Primary Key)
- user_id (UUID, Foreign Key to auth.users)
- address_line_1, address_line_2 (TEXT)
- city, state, postal_code, country (VARCHAR)
- address_type (ENUM: home, work, shipping, billing)
- is_default (BOOLEAN)
- address_label (VARCHAR)
- created_at, updated_at (TIMESTAMPTZ)
```

**Indexes**:

- User ID lookup
- Default address filtering
- Address type grouping
- Geographic queries (country, city)

---

### 2. Profiles Table (`public.profiles`)

**Purpose**: Extended user profiles with comprehensive information and role management.

**Key Features**:

- Role-based access (Admin, Vendor, User)
- Shop information for vendors
- Privacy and notification settings
- Profile completion tracking
- Social media integration
- Referral system

**Schema**:

```sql
- id (UUID, Primary Key, References auth.users)
- full_name, username, avatar_url, bio (Profile Info)
- role (CHAR: A=Admin, V=Vendor, U=User)
- gender (BOOLEAN: true=female)
- phone (Contact Info)
- shop_* (Vendor-specific fields)
- notification_preferences, privacy_settings (JSONB)
- preferred_currency, preferred_language
- device_info, last_login_* (Analytics)
- profile_completion_percentage
- account_status, verification flags
- social_links (JSONB)
- referral_code, referred_by
- created_at, updated_at
```

**Indexes**:

- Role-based queries
- Username uniqueness
- Account status filtering
- Shop verification
- Referral tracking
- Geographic and demographic analysis

---

## 🔧 Database Functions

### Core Functions:

1. **`generate_unique_username()`**

   - Creates unique usernames with 'SHE' prefix
   - Handles conflicts with incremental suffixes
   - Fallback to timestamp for uniqueness

2. **`generate_referral_code()`**

   - Creates 6-character alphanumeric codes
   - Ensures uniqueness across all users
   - Secure random generation

3. **`calculate_profile_completion()`**

   - Dynamic completion percentage calculation
   - Different scoring for users vs vendors
   - Includes address information in scoring

4. **`handle_addresses_updated_at()`**

   - Automatic timestamp management
   - Triggered on address updates

5. **`handle_default_address()`**
   - Ensures only one default per address type
   - Maintains data consistency

---

## 🔒 Security Policies (RLS)

### Addresses Security:

- ✅ Users can manage their own addresses
- ✅ Admins have full access to all addresses
- ❌ Cross-user address access blocked

### Profiles Security:

- ✅ Users can view/edit their own profiles
- ✅ Public profiles viewable by all (privacy settings)
- ✅ Verified vendor profiles visible to authenticated users
- ✅ Admins have full access
- ❌ Private profile data protected

---

## 🚀 Migration Setup Instructions

### Prerequisites

- Supabase CLI installed
- Project linked to Supabase
- Database access permissions

### Step 1: Initialize Supabase (if not done)

```bash
# Login to Supabase
supabase login

# Initialize project
supabase init

# Link to your project
supabase link --project-ref YOUR_PROJECT_REF
```

### Step 2: Apply All Migrations

```bash
# Apply all migrations in order
supabase db push

# Or apply specific migration
supabase migration up --file 001_create_addresses_table.sql

# Alternative: Use the included migration script
node migrate.js
```

### Step 3: Verify Migration Status

```bash
# Check migration status
supabase migration list

# Check for any issues
supabase db diff
```

### Step 4: Seed Initial Data (Optional)

```bash
# Apply seed data
supabase migration up --file 006_seed_data.sql
```

---

## 🔍 Verification Steps

After running migrations, verify the setup:

### 1. Check Tables

```sql
-- Verify tables exist
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
AND table_name IN ('profiles', 'addresses');
```

### 2. Check RLS Policies

```sql
-- Verify RLS is enabled
SELECT schemaname, tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
AND tablename IN ('profiles', 'addresses');
```

### 3. Check Functions

```sql
-- Verify functions exist
SELECT routine_name
FROM information_schema.routines
WHERE routine_schema = 'public'
AND routine_type = 'FUNCTION';
```

### 4. Test Basic Operations

```sql
-- Test profile creation (replace with actual user ID)
INSERT INTO public.profiles (id, username, role)
VALUES ('uuid-here', 'testuser', 'U');

-- Test address creation
INSERT INTO public.addresses (user_id, address_line_1, city, state, postal_code)
VALUES ('uuid-here', '123 Test St', 'Mumbai', 'Maharashtra', '400001');
```

---

## 🔄 Migration Management

### Rolling Back Migrations

```bash
# Reset to specific migration
supabase migration down --file 006_seed_data.sql

# Reset all migrations (⚠️ DESTRUCTIVE)
supabase db reset
```

### Creating New Migrations

```bash
# Create new migration file
supabase migration new add_new_feature

# Generate migration from schema changes
supabase db diff --file new_migration_name
```

---

## 📈 Performance Monitoring

### Key Metrics to Monitor:

- Query performance on indexed columns
- RLS policy execution time
- Profile completion calculation efficiency
- Address lookup speed

### Optimization Tips:

- Use indexes for frequently queried columns
- Monitor slow queries with `pg_stat_statements`
- Regular VACUUM and ANALYZE operations
- Consider partitioning for large datasets

---

## 🛠️ Troubleshooting

### Common Issues:

1. **Migration Fails**

   ```bash
   # Check current state
   supabase status

   # Reset and retry
   supabase db reset
   supabase db push

   # Or use the migration script
   node migrate.js --test
   ```

2. **RLS Blocking Queries**

   ```sql
   -- Temporarily disable RLS for debugging (⚠️ Be careful)
   ALTER TABLE public.profiles DISABLE ROW LEVEL SECURITY;
   ```

3. **Function Permissions**

   ```sql
   -- Grant necessary permissions
   GRANT EXECUTE ON FUNCTION public.generate_unique_username TO authenticated;
   ```

4. **Environment Variables**
   ```bash
   # Check your .env file has the correct variables
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
   SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
   DATABASE_URL=your_direct_database_connection_string
   ```

### Getting Help:

- Check Supabase logs: `supabase logs`
- Database logs: Check Supabase dashboard
- Community: [Supabase Discord](https://discord.supabase.com/)

---

## 🔮 Future Considerations

### Planned Enhancements:

- Product catalog tables
- Order management system
- Payment processing integration
- Advanced analytics tables
- Real-time notifications

### Scalability Preparations:

- Database partitioning strategies
- Read replicas configuration
- Caching layer implementation
- Archive data management

---

## 📞 Support & Contact

For technical issues or questions about the database schema:

- **Technical Lead**: [Your Name]
- **Database Team**: [Team Email]
- **Documentation**: [Internal Wiki Link]
- **Emergency Contact**: [Emergency Contact]

---

## 📝 Version History

| Version | Date       | Changes              | Migration Files |
| ------- | ---------- | -------------------- | --------------- |
| 1.0.0   | 2025-01-XX | Initial schema setup | 001-006         |
| 1.1.0   | 2025-XX-XX | Address improvements | 007             |
| 1.2.0   | 2025-XX-XX | Profile enhancements | 008             |

---

**⚠️ Important Notes:**

- Always backup before major migrations
- Test migrations in staging environment first
- Coordinate with team before schema changes
- Follow semantic versioning for migrations
- Document all custom functions and triggers

---

_This documentation is maintained by the SHEconomy development team. Last updated: $(date)_
