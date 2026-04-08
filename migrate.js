const { Client } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

class MigrationRunner {    constructor() {
        // Build connection string from environment variables
        const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
        const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY; // Changed from SUPABASE_SERVICE_ROLE_KEY to match .env file
        
        // Check for direct database URL first
        let connectionString = process.env.DATABASE_URL;
        
        if (!connectionString && supabaseUrl && serviceRoleKey) {
            // Extract project reference from Supabase URL
            const projectRef = supabaseUrl.replace('https://', '').replace('.supabase.co', '');
            
            // Try different connection approaches
            // Option 1: Use connection pooler
            connectionString = `postgresql://postgres.${projectRef}:${serviceRoleKey}@aws-0-us-west-1.pooler.supabase.com:5432/postgres`;
        }
        
        if (!connectionString) {
            throw new Error(`Missing database connection. Please provide either:
1. DATABASE_URL in your .env file, or
2. Both NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY

For Supabase, you can find the DATABASE_URL in your project settings under Database > Connection string.`);
        }
        
        this.client = new Client({
            connectionString: connectionString,
            ssl: { rejectUnauthorized: false }
        });
        
        this.migrationsDir = path.join(__dirname, 'supabase', 'migrations');
        this.migrationFiles = [
            '001_create_addresses_table.sql',
            '002_create_profiles_table.sql',
            '003_create_functions.sql',
            '004_create_triggers.sql',
            '005_create_views.sql',
            '006_seed_data.sql',
            '040_create_ai_ranking_tables.sql',
            '060_create_follows_table.sql',
            '061_create_support_tables.sql'
        ];
    }

    async connect() {
        try {
            await this.client.connect();
            console.log('✅ Connected to Supabase database');
        } catch (error) {
            console.error('❌ Failed to connect to database:', error.message);
            console.error('Make sure your .env file has the correct NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
            process.exit(1);
        }
    }

    async disconnect() {
        await this.client.end();
        console.log('📤 Disconnected from database');
    }

    async checkMigrationTable() {
        try {
            const result = await this.client.query(`
                SELECT EXISTS (
                    SELECT FROM information_schema.tables 
                    WHERE table_schema = 'public' 
                    AND table_name = 'migrations_log'
                );
            `);
            return result.rows[0].exists;
        } catch (error) {
            return false;
        }
    }

    async createMigrationTable() {
        try {
            await this.client.query(`
                CREATE TABLE IF NOT EXISTS public.migrations_log (
                    id SERIAL PRIMARY KEY,
                    migration_name VARCHAR(255) UNIQUE NOT NULL,
                    executed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                    execution_time_ms INTEGER,
                    success BOOLEAN DEFAULT true,
                    error_message TEXT
                );
            `);
            console.log('✅ Migration tracking table created/verified');
        } catch (error) {
            console.error('❌ Failed to create migration table:', error.message);
            throw error;
        }
    }

    async getExecutedMigrations() {
        try {
            const result = await this.client.query(`
                SELECT migration_name 
                FROM public.migrations_log 
                WHERE success = true 
                ORDER BY executed_at;
            `);
            return result.rows.map(row => row.migration_name);
        } catch (error) {
            return [];
        }
    }

    async logMigration(filename, executionTime, success, errorMessage = null) {
        try {
            await this.client.query(`
                INSERT INTO public.migrations_log 
                (migration_name, executed_at, execution_time_ms, success, error_message) 
                VALUES ($1, NOW(), $2, $3, $4)
                ON CONFLICT (migration_name) DO UPDATE SET
                executed_at = NOW(),
                execution_time_ms = $2,
                success = $3,
                error_message = $4;
            `, [filename, executionTime, success, errorMessage]);
        } catch (logError) {
            console.error('Failed to log migration:', logError.message);
        }
    }

    async executeMigration(filename) {
        const filePath = path.join(this.migrationsDir, filename);
        
        if (!fs.existsSync(filePath)) {
            throw new Error(`Migration file not found: ${filename}`);
        }

        const sql = fs.readFileSync(filePath, 'utf8');
        const startTime = Date.now();
        
        try {
            console.log(`🔄 Executing migration: ${filename}`);
            await this.client.query(sql);
            const executionTime = Date.now() - startTime;
            console.log(`✅ Migration completed: ${filename} (${executionTime}ms)`);
            
            // Log successful migration
            await this.logMigration(filename, executionTime, true);
            return true;
        } catch (error) {
            const executionTime = Date.now() - startTime;
            console.error(`❌ Migration failed: ${filename} (${executionTime}ms)`);
            console.error(`Error: ${error.message}`);
            
            // Log failed migration
            await this.logMigration(filename, executionTime, false, error.message);
            throw error;
        }
    }

    async runMigrations() {
        await this.connect();
        
        try {
            // Ensure migration tracking table exists
            await this.createMigrationTable();
            
            const executedMigrations = await this.getExecutedMigrations();

            console.log('📋 Migration Status:');
            console.log('===================');
            
            for (const filename of this.migrationFiles) {
                const isExecuted = executedMigrations.includes(filename);
                console.log(`${isExecuted ? '✅' : '⏸️ '} ${filename}`);
            }
            
            const pendingMigrations = this.migrationFiles.filter(
                filename => !executedMigrations.includes(filename)
            );

            if (pendingMigrations.length === 0) {
                console.log('\n🎉 All migrations are up to date!');
                return;
            }

            console.log(`\n🔄 Running ${pendingMigrations.length} pending migration(s)...`);
            console.log('========================================');

            for (const filename of pendingMigrations) {
                await this.executeMigration(filename);
            }

            console.log('\n🎉 All migrations completed successfully!');
            
        } catch (error) {
            console.error('\n💥 Migration process failed:', error.message);
            process.exit(1);
        } finally {
            await this.disconnect();
        }
    }

    async resetDatabase() {
        await this.connect();
        
        try {
            console.log('⚠️  WARNING: This will delete all data in the database!');
            console.log('🔄 Resetting database...');
            
            // Drop all custom tables but preserve auth and storage schemas
            await this.client.query(`
                -- Drop custom tables
                DROP TABLE IF EXISTS public.migrations_log CASCADE;
                DROP TABLE IF EXISTS public.addresses CASCADE;
                DROP TABLE IF EXISTS public.profiles CASCADE;
                
                -- Recreate migration tracking table
                CREATE TABLE public.migrations_log (
                    id SERIAL PRIMARY KEY,
                    migration_name VARCHAR(255) UNIQUE NOT NULL,
                    executed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                    execution_time_ms INTEGER,
                    success BOOLEAN DEFAULT true,
                    error_message TEXT
                );
            `);
            
            console.log('✅ Database reset completed');
            console.log('🔄 Running all migrations...');
            
            // Run all migrations
            for (const filename of this.migrationFiles) {
                await this.executeMigration(filename);
            }
            
            console.log('\n🎉 Database reset and migration completed!');
            
        } catch (error) {
            console.error('\n💥 Database reset failed:', error.message);
            process.exit(1);
        } finally {
            await this.disconnect();
        }
    }

    async showStatus() {
        await this.connect();
        
        try {
            await this.createMigrationTable();
            const executedMigrations = await this.getExecutedMigrations();
            
            console.log('📋 Migration Status:');
            console.log('===================');
            
            for (const filename of this.migrationFiles) {
                const isExecuted = executedMigrations.includes(filename);
                console.log(`${isExecuted ? '✅' : '⏸️ '} ${filename}`);
            }
            
            const pendingCount = this.migrationFiles.length - executedMigrations.length;
            console.log(`\n📊 Summary: ${executedMigrations.length} executed, ${pendingCount} pending`);
            
            if (pendingCount > 0) {
                console.log('\n💡 Run "node migrate.js" to execute pending migrations');
            }
            
        } catch (error) {
            console.error('💥 Failed to get migration status:', error.message);
            process.exit(1);
        } finally {
            await this.disconnect();
        }
    }

}

// CLI interface
async function main() {
    const args = process.argv.slice(2);
    const runner = new MigrationRunner();
    
    console.log('🚀 SHEconomy Database Migration Tool');
    console.log('===================================\n');
    
    if (args.includes('--reset')) {
        console.log('⚠️  You are about to reset the entire database!');
        console.log('This will DELETE ALL DATA. Are you sure? (This action cannot be undone)');
        console.log('To proceed, run: node migrate.js --reset --confirm');
        
        if (args.includes('--confirm')) {
            await runner.resetDatabase();
        } else {
            console.log('❌ Reset cancelled. Use --confirm flag to proceed.');
        }
    } else if (args.includes('--status')) {
        await runner.showStatus();
    } else {
        await runner.runMigrations();
    }
}

if (require.main === module) {
    main().catch(error => {
        console.error('💥 Migration script failed:', error);
        process.exit(1);
    });
}

module.exports = MigrationRunner;
