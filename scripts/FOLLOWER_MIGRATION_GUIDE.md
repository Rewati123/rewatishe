# Follower Migration Script - Comprehensive Guide

## Overview

This script migrates follower/following relationships from a MySQL database (phpMyAdmin) to Supabase. It supports both full migrations and single-user migrations with comprehensive error handling, duplicate detection, and detailed logging.

## Features

✅ **Batch Processing** - Processes records in configurable batches to avoid memory issues  
✅ **Duplicate Detection** - Automatically skips relationships that already exist  
✅ **Single User Migration** - Migrate followers for a specific user only  
✅ **Dry Run Mode** - Test the migration without making any changes  
✅ **Comprehensive Logging** - Detailed JSON logs of all operations  
✅ **Error Recovery** - Continue migration even if some batches fail  
✅ **Progress Tracking** - Real-time progress indicators  
✅ **User Mapping** - Automatically maps old MySQL user IDs to new Supabase UUIDs

## Prerequisites

```bash
# Install required dependencies
npm install mysql2 @supabase/supabase-js
```

## Configuration

Edit the `config` object in `migrate-followers.js`:

```javascript
const config = {
  mysql: {
    host: "your-mysql-host",
    port: 2083,
    user: "your-username",
    password: "your-password",
    database: "your-database",
  },
  supabase: {
    url: "your-supabase-url",
    serviceRoleKey: "your-service-role-key",
  },
  migration: {
    batchSize: 100, // Records per batch
    dryRun: false, // Test mode
    singleUserId: null, // Specific user ID
    skipDuplicates: true, // Skip existing relationships
    continueOnError: true, // Keep going on errors
  },
};
```

## Command Line Usage

### Basic Commands

```bash
# Show help
node migrate-followers.js --help

# Dry run (test without making changes)
node migrate-followers.js --dry-run

# Live migration (all users)
node migrate-followers.js

# Migrate single user
node migrate-followers.js --user-id 12345

# Migrate single user (dry run)
node migrate-followers.js --user-id 12345 --dry-run
```

### Advanced Options

```bash
# Custom batch size
node migrate-followers.js --batch-size 50

# Don't skip duplicates (attempt to insert all)
node migrate-followers.js --no-skip-duplicates

# Stop on first error
node migrate-followers.js --no-continue-on-error

# Combined options
node migrate-followers.js --user-id 12345 --batch-size 50 --skip-duplicates --dry-run
```

### All Available Options

| Option                   | Short     | Description                 | Default |
| ------------------------ | --------- | --------------------------- | ------- |
| `--dry-run`              | `-d`      | Run without making changes  | `false` |
| `--user-id <id>`         | `-u <id>` | Migrate specific user only  | `null`  |
| `--batch-size <n>`       | `-b <n>`  | Records per batch           | `100`   |
| `--skip-duplicates`      | `-s`      | Skip existing relationships | `true`  |
| `--no-skip-duplicates`   | -         | Don't skip duplicates       | -       |
| `--continue-on-error`    | `-c`      | Continue on batch failures  | `true`  |
| `--no-continue-on-error` | -         | Stop on first error         | -       |
| `--help`                 | `-h`      | Show help message           | -       |

## Migration Process

### 1. Initialize Connections

- Connects to MySQL database
- Connects to Supabase with service role key

### 2. User Mapping

- Fetches all profiles from Supabase
- Extracts old user IDs from `device_info` field
- Creates mapping: `old_mysql_id` → `new_supabase_uuid`

### 3. Fetch Follower Data

- Retrieves follower records from MySQL
- If `--user-id` specified, only fetches records for that user
- Orders records by ID for consistent processing

### 4. Batch Processing

For each batch:

- Validates user mappings exist
- Checks for self-follows (rejected)
- Checks for existing relationships (if `skipDuplicates` enabled)
- Transforms records to Supabase format
- Inserts valid records
- Logs failures and duplicates

### 5. Logging & Summary

- Saves detailed JSON log
- Prints comprehensive summary
- Reports statistics

## Output Files

### Migration Log (`followers-migration-log.json`)

```json
{
  "startTime": "2025-01-15T10:30:00.000Z",
  "endTime": "2025-01-15T10:32:15.000Z",
  "totalRecords": 5000,
  "successful": 4850,
  "failed": 50,
  "skipped": 100,
  "duplicates": 100,
  "errors": [],
  "batches": [...],
  "failedRecords": [...],
  "duplicateRecords": [...],
  "statistics": {
    "usersMigrated": 450,
    "relationshipsCreated": 4850,
    "averageBatchTime": 1250
  }
}
```

## Understanding the Output

### Console Output

```
============================================================
🚀 Starting migration of 5000 records...
📝 Mode: LIVE
📦 Batch Size: 100
🔄 Skip Duplicates: Yes
⚠️ Continue On Error: Yes
============================================================

📦 Processing batch 1/50 (records 1 to 100)
✅ Batch 1: Inserted 95 records, skipped 5 duplicates
📊 Progress: 2.0%

...

============================================================
📊 MIGRATION SUMMARY
============================================================
Total Records: 5000
✅ Successful: 4850
❌ Failed: 50
⏭️  Skipped (Duplicates): 100
📝 Mode: LIVE
⏱️  Duration: 2m 15s
⚡ Average Batch Time: 1.25s
📦 Total Batches: 50
👥 Unique Users Involved: 450
🔗 Relationships Created: 4850
============================================================

📈 Success Rate: 97.00%
```

## Error Handling

### Common Errors

**User mapping not found**

```
User mapping not found - follower: 12345 (not found), following: 67890 (found)
```

**Solution**: User ID 12345 doesn't exist in Supabase profiles. Check device_info data.

**Self-follow not allowed**

```
Self-follow not allowed
```

**Solution**: Automatic - record is skipped (user trying to follow themselves).

**Follow relationship already exists**

```
Follow relationship already exists
```

**Solution**: Automatic - skipped if `skipDuplicates` is enabled.

### Troubleshooting

1. **No records migrated**

   - Check MySQL connection details
   - Verify `Wo_Followers` table exists
   - Check user ID if using `--user-id`

2. **All records failing**

   - Check Supabase service role key
   - Verify `follows` table exists in Supabase
   - Check user ID mappings

3. **Slow migration**
   - Reduce batch size: `--batch-size 50`
   - Check network connection
   - Check database performance

## Best Practices

### 1. Always Dry Run First

```bash
node migrate-followers.js --dry-run
```

### 2. Test Single User

```bash
node migrate-followers.js --user-id 12345 --dry-run
node migrate-followers.js --user-id 12345
```

### 3. Monitor Logs

Check `followers-migration-log.json` for detailed results.

### 4. Backup Data

Backup both MySQL and Supabase before live migration.

### 5. Use Appropriate Batch Size

- Small batches (50-100): More reliable, slower
- Large batches (500-1000): Faster, more memory

## Example Workflows

### Full Migration Workflow

```bash
# Step 1: Dry run to check everything
node migrate-followers.js --dry-run

# Step 2: Test with one user
node migrate-followers.js --user-id 12345 --dry-run
node migrate-followers.js --user-id 12345

# Step 3: Run full migration
node migrate-followers.js

# Step 4: Check logs
cat followers-migration-log.json
```

### Re-run Failed Records

If some records failed, you can:

1. Fix the issue (user mappings, permissions, etc.)
2. Re-run with `--skip-duplicates` to only insert new records

```bash
node migrate-followers.js --skip-duplicates
```

## Database Schema

### Source (MySQL - Wo_Followers)

```sql
CREATE TABLE Wo_Followers (
  id INT PRIMARY KEY,
  follower_id INT,
  following_id INT,
  active INT,
  notify INT,
  is_typing INT,
  time INT
);
```

### Target (Supabase - follows)

```sql
CREATE TABLE follows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id UUID REFERENCES profiles(id),
  following_id UUID REFERENCES profiles(id),
  status VARCHAR DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT now(),
  meta_data JSONB
);
```

## Support

For issues or questions:

1. Check the migration log file
2. Review error messages in console
3. Use `--dry-run` to test without changes
4. Start with `--user-id` for single user testing

## License

Internal use only - SHEconomy Migration Tools
