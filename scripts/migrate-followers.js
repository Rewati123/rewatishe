const mysql = require("mysql2/promise");
const { createClient } = require("@supabase/supabase-js");
const fs = require("fs");
const path = require("path");

// Configuration
const config = {
  // MySQL (phpMyAdmin) configuration
  mysql: {
    host: "216.137.184.39",
    port: 3306, // Fixed: Changed from 2083 to 3306 (standard MySQL port)
    user: "sheconom",
    password: "India!@#$4312",
    database: "sheconom_community",
    ssl: {
      rejectUnauthorized: false,
    },
  },

  // Supabase configuration
  supabase: {
    url: "https://zsaqrrzwygzwrlzgymxk.supabase.co",
    serviceRoleKey:
      "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpzYXFycnp3eWd6d3Jsemd5bXhrIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MTI1NjAzMywiZXhwIjoyMDY2ODMyMDMzfQ.VMJliCU-UdarTyKnrD9O3lioaeYIg2AgGkmq7UBUGSs",
  },

  // Migration settings
  migration: {
    batchSize: 100,
    dryRun: false, // Set to true for testing
    singleUserId: null, // Set to specific user ID to migrate only their followers
    logFile: "followers-migration-log.json",
    skipDuplicates: true, // Skip records that already exist
    continueOnError: true, // Continue migration even if some records fail
  },
};

class FollowerMigration {
  constructor(config) {
    this.config = config;
    this.mysqlConn = null;
    this.supabase = null;
    this.migrationLog = {
      startTime: null,
      endTime: null,
      totalRecords: 0,
      successful: 0,
      failed: 0,
      skipped: 0,
      duplicates: 0,
      errors: [],
      batches: [],
      successfulRecords: [], // Detailed successful records with audit info
      failedRecords: [], // Detailed failed records with audit info
      duplicateRecords: [], // Records that already exist with audit info
      statistics: {
        usersMigrated: new Set(),
        relationshipsCreated: 0,
        averageBatchTime: 0,
      },
    };
  }

  async initialize() {
    try {
      console.log("🔌 Initializing database connections...");

      // Initialize MySQL connection with retry logic
      const maxRetries = 3;
      let lastError = null;

      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
          console.log(
            `   Attempting MySQL connection (${attempt}/${maxRetries})...`
          );

          this.mysqlConn = await mysql.createConnection({
            host: this.config.mysql.host,
            port: this.config.mysql.port,
            user: this.config.mysql.user,
            password: this.config.mysql.password,
            database: this.config.mysql.database,
            connectTimeout: 30000, // 30 seconds timeout
            ssl: this.config.mysql.ssl,
          });

          // Test the connection
          await this.mysqlConn.ping();
          console.log("   ✅ MySQL connection successful");
          break;
        } catch (error) {
          lastError = error;
          console.warn(`   ⚠️ Attempt ${attempt} failed: ${error.message}`);

          if (attempt < maxRetries) {
            console.log(`   ⏳ Retrying in 3 seconds...`);
            await new Promise((resolve) => setTimeout(resolve, 3000));
          }
        }
      }

      if (!this.mysqlConn) {
        throw new Error(
          `Failed to connect to MySQL after ${maxRetries} attempts.\n` +
            `Last error: ${lastError.message}\n` +
            `Troubleshooting:\n` +
            `  - Check if MySQL server is running and accessible\n` +
            `  - Verify host: ${this.config.mysql.host}:${this.config.mysql.port}\n` +
            `  - Check firewall settings\n` +
            `  - Verify SSL configuration\n` +
            `  - Ensure credentials are correct`
        );
      }

      // Initialize Supabase client
      console.log("   Initializing Supabase connection...");
      this.supabase = createClient(
        this.config.supabase.url,
        this.config.supabase.serviceRoleKey
      );

      // Test Supabase connection
      const { data, error } = await this.supabase
        .from("profiles")
        .select("id")
        .limit(1);

      if (error) {
        throw new Error(`Supabase connection test failed: ${error.message}`);
      }

      console.log("   ✅ Supabase connection successful");
      console.log("✅ All database connections established");
      return true;
    } catch (error) {
      console.error(
        "❌ Failed to initialize database connections:",
        error.message
      );
      throw error;
    }
  }

  async getUserIdMapping() {
    try {
      console.log("🔍 Fetching user ID mapping from Supabase...");

      // Fetch ALL profiles (not limited by default 1000 row limit)
      let allProfiles = [];
      let hasMore = true;
      let offset = 0;
      const pageSize = 1000;

      while (hasMore) {
        const { data, error } = await this.supabase
          .from("profiles")
          .select("id, device_info")
          .not("device_info", "is", null)
          .range(offset, offset + pageSize - 1);

        if (error) throw error;

        if (data && data.length > 0) {
          allProfiles = allProfiles.concat(data);
          offset += data.length;

          if (data.length < pageSize) {
            hasMore = false;
          }
        } else {
          hasMore = false;
        }
      }

      console.log(`   Fetched ${allProfiles.length} profiles from Supabase`);

      const userIdMap = new Map();

      allProfiles.forEach((profile) => {
        try {
          const deviceInfo =
            typeof profile.device_info === "string"
              ? JSON.parse(profile.device_info)
              : profile.device_info;

          if (
            deviceInfo.source_api_data &&
            deviceInfo.source_api_data.user_id
          ) {
            const oldUserId = deviceInfo.source_api_data.user_id.toString();
            userIdMap.set(oldUserId, profile.id);
          }
        } catch (parseError) {
          console.warn(
            `⚠️ Could not parse device_info for profile ${profile.id}`
          );
        }
      });

      console.log(`✅ Found ${userIdMap.size} user mappings`);
      return userIdMap;
    } catch (error) {
      console.error("❌ Failed to fetch user ID mapping:", error.message);
      throw error;
    }
  }

  async checkUserExistsInMySQL(userId) {
    try {
      const [rows] = await this.mysqlConn.execute(
        "SELECT user_id, username FROM `Wo_Users` WHERE user_id = ?",
        [userId]
      );
      return rows.length > 0 ? rows[0] : null;
    } catch (error) {
      console.warn(`⚠️ Error checking MySQL user ${userId}: ${error.message}`);
      return null;
    }
  }
  async getFollowerData(singleUserId = null) {
    try {
      console.log("📊 Fetching follower data from MySQL...");

      let query = "SELECT * FROM `Wo_Followers`";
      let params = [];

      if (singleUserId) {
        query += " WHERE `follower_id` = ? OR `following_id` = ?";
        params = [singleUserId, singleUserId];
        console.log(`🔍 Fetching followers for user ID: ${singleUserId}`);
      }

      query += " ORDER BY `id` ASC"; // Ensure consistent ordering

      const [rows] = await this.mysqlConn.execute(query, params);

      console.log(`✅ Found ${rows.length} follower records`);

      if (rows.length === 0) {
        console.warn("⚠️ No follower records found!");
      }

      return rows;
    } catch (error) {
      console.error("❌ Failed to fetch follower data:", error.message);
      throw error;
    }
  }

  transformFollowerRecord(oldRecord, followerUuid, followingUuid) {
    const metaData = {
      migration_source: "phpmyadmin sheconom_community",
      original_id: oldRecord.id,
      original_follower_id: oldRecord.follower_id,
      original_following_id: oldRecord.following_id,
      original_is_typing: oldRecord.is_typing,
      original_active: oldRecord.active,
      original_notify: oldRecord.notify,
      original_time: oldRecord.time,
      migrated_at: new Date().toISOString(),
    };

    return {
      follower_id: followerUuid,
      following_id: followingUuid,
      status: "active",
      created_at: new Date().toISOString(),
      meta_data: metaData,
    };
  }

  async checkExistingFollow(followerUuid, followingUuid) {
    try {
      const { data, error } = await this.supabase
        .from("follows")
        .select("id")
        .eq("follower_id", followerUuid)
        .eq("following_id", followingUuid)
        .single();

      if (error && error.code !== "PGRST116") {
        // PGRST116 is "no rows returned" which is expected
        throw error;
      }

      return !!data;
    } catch (error) {
      console.warn(`⚠️ Error checking existing follow: ${error.message}`);
      return false;
    }
  }

  async migrateBatch(followerRecords, userIdMap, batchNumber) {
    const batchStartTime = Date.now();
    const batchLog = {
      batchNumber,
      startTime: new Date().toISOString(),
      processed: 0,
      successful: 0,
      failed: 0,
      skipped: 0,
      duplicates: 0,
      errors: [],
    };

    const validRecords = [];
    const failedRecords = [];
    const duplicateRecords = [];
    const successfulRecords = [];

    // Validate and transform records
    for (const record of followerRecords) {
      const auditInfo = {
        originalRecord: {
          id: record.id,
          follower_id: record.follower_id,
          following_id: record.following_id,
          active: record.active,
          time: record.time,
        },
        followerStatus: {
          mysql_user_id: record.follower_id,
          exists_in_supabase: false,
          supabase_uuid: null,
          exists_in_mysql: false,
          mysql_username: null,
        },
        followingStatus: {
          mysql_user_id: record.following_id,
          exists_in_supabase: false,
          supabase_uuid: null,
          exists_in_mysql: false,
          mysql_username: null,
        },
        migrated: false,
        migration_timestamp: null,
        error: null,
        skip_reason: null,
      };

      try {
        const followerUuid = userIdMap.get(record.follower_id.toString());
        const followingUuid = userIdMap.get(record.following_id.toString());

        // Check follower status
        auditInfo.followerStatus.exists_in_supabase = !!followerUuid;
        auditInfo.followerStatus.supabase_uuid = followerUuid || null;

        if (!followerUuid) {
          const mysqlUser = await this.checkUserExistsInMySQL(
            record.follower_id
          );
          auditInfo.followerStatus.exists_in_mysql = !!mysqlUser;
          if (mysqlUser) {
            auditInfo.followerStatus.mysql_username = mysqlUser.username;
          }
        } else {
          auditInfo.followerStatus.exists_in_mysql = true; // If in Supabase, must exist in MySQL
        }

        // Check following status
        auditInfo.followingStatus.exists_in_supabase = !!followingUuid;
        auditInfo.followingStatus.supabase_uuid = followingUuid || null;

        if (!followingUuid) {
          const mysqlUser = await this.checkUserExistsInMySQL(
            record.following_id
          );
          auditInfo.followingStatus.exists_in_mysql = !!mysqlUser;
          if (mysqlUser) {
            auditInfo.followingStatus.mysql_username = mysqlUser.username;
          }
        } else {
          auditInfo.followingStatus.exists_in_mysql = true;
        }

        // Validate mapping
        if (!followerUuid || !followingUuid) {
          const missingParts = [];
          if (!followerUuid) {
            const location = auditInfo.followerStatus.exists_in_mysql
              ? "exists in MySQL but not migrated to Supabase"
              : "not found in MySQL or Supabase";
            missingParts.push(`follower: ${record.follower_id} (${location})`);
          }
          if (!followingUuid) {
            const location = auditInfo.followingStatus.exists_in_mysql
              ? "exists in MySQL but not migrated to Supabase"
              : "not found in MySQL or Supabase";
            missingParts.push(
              `following: ${record.following_id} (${location})`
            );
          }
          throw new Error(
            `User mapping not found - ${missingParts.join(", ")}`
          );
        }

        // Check for self-follow
        if (followerUuid === followingUuid) {
          throw new Error("Self-follow not allowed");
        }

        // Check for existing relationship if skipDuplicates is enabled
        if (this.config.migration.skipDuplicates) {
          const exists = await this.checkExistingFollow(
            followerUuid,
            followingUuid
          );

          if (exists) {
            auditInfo.skip_reason =
              "Follow relationship already exists in Supabase";
            duplicateRecords.push(auditInfo);
            batchLog.duplicates++;
            continue;
          }
        }

        const transformedRecord = this.transformFollowerRecord(
          record,
          followerUuid,
          followingUuid
        );
        validRecords.push(transformedRecord);

        // Store audit info for successful records (to be updated after insert)
        successfulRecords.push(auditInfo);

        // Track users involved in migration
        this.migrationLog.statistics.usersMigrated.add(followerUuid);
        this.migrationLog.statistics.usersMigrated.add(followingUuid);
      } catch (error) {
        auditInfo.error = error.message;
        failedRecords.push(auditInfo);
        batchLog.failed++;
      }
    }

    batchLog.processed = followerRecords.length;
    batchLog.skipped = duplicateRecords.length;

    // Insert valid records if not in dry run mode
    if (validRecords.length > 0 && !this.config.migration.dryRun) {
      try {
        const { data, error } = await this.supabase
          .from("follows")
          .insert(validRecords)
          .select();

        if (error) {
          throw error;
        }

        batchLog.successful = validRecords.length;
        this.migrationLog.statistics.relationshipsCreated +=
          validRecords.length;

        // Mark successful records as migrated
        const migrationTimestamp = new Date().toISOString();
        successfulRecords.forEach((auditInfo) => {
          auditInfo.migrated = true;
          auditInfo.migration_timestamp = migrationTimestamp;
        });

        // Store successful records in log
        this.migrationLog.successfulRecords.push(...successfulRecords);

        console.log(
          `✅ Batch ${batchNumber}: Inserted ${validRecords.length} records${
            batchLog.duplicates > 0
              ? `, skipped ${batchLog.duplicates} duplicates`
              : ""
          }`
        );
      } catch (error) {
        if (!this.config.migration.continueOnError) {
          throw error;
        }

        batchLog.failed += validRecords.length;
        batchLog.errors.push(`Insert error: ${error.message}`);
        console.error(
          `❌ Batch ${batchNumber}: Insert failed - ${error.message}`
        );

        // Move all valid records to failed due to bulk insert failure
        successfulRecords.forEach((auditInfo) => {
          auditInfo.error = `Bulk insert failed: ${error.message}`;
          failedRecords.push(auditInfo);
        });
      }
    } else if (this.config.migration.dryRun) {
      // Dry run - just count what would be inserted
      batchLog.successful = validRecords.length;

      // Mark as "would migrate"
      const migrationTimestamp = new Date().toISOString();
      successfulRecords.forEach((auditInfo) => {
        auditInfo.migrated = false; // Not actually migrated in dry run
        auditInfo.migration_timestamp = `DRY_RUN_${migrationTimestamp}`;
      });

      // Store in successful records for audit
      this.migrationLog.successfulRecords.push(...successfulRecords);

      console.log(
        `🔍 Batch ${batchNumber}: DRY RUN - Would insert ${validRecords.length} records, skip ${batchLog.duplicates} duplicates, fail ${failedRecords.length} records`
      );
    }

    // Store failed and duplicate records
    this.migrationLog.failedRecords.push(...failedRecords);
    this.migrationLog.duplicateRecords.push(...duplicateRecords);

    batchLog.endTime = new Date().toISOString();
    batchLog.duration = Date.now() - batchStartTime;
    this.migrationLog.batches.push(batchLog);

    return {
      successful: batchLog.successful,
      failed: batchLog.failed,
      skipped: batchLog.skipped,
      duplicates: batchLog.duplicates,
      errors: batchLog.errors,
    };
  }

  async runMigration() {
    this.migrationLog.startTime = new Date().toISOString();

    try {
      await this.initialize();

      // Get user ID mapping
      const userIdMap = await this.getUserIdMapping();

      if (userIdMap.size === 0) {
        throw new Error(
          "No user mappings found. Cannot proceed with migration."
        );
      }

      // Get follower data
      const followerData = await this.getFollowerData(
        this.config.migration.singleUserId
      );

      if (followerData.length === 0) {
        console.log("⚠️ No follower data to migrate. Exiting.");
        return;
      }

      this.migrationLog.totalRecords = followerData.length;

      console.log(`\n${"=".repeat(60)}`);
      console.log(`🚀 Starting migration of ${followerData.length} records...`);
      console.log(
        `📝 Mode: ${this.config.migration.dryRun ? "DRY RUN" : "LIVE"}`
      );
      console.log(`📦 Batch Size: ${this.config.migration.batchSize}`);
      console.log(
        `🔄 Skip Duplicates: ${
          this.config.migration.skipDuplicates ? "Yes" : "No"
        }`
      );
      console.log(
        `⚠️ Continue On Error: ${
          this.config.migration.continueOnError ? "Yes" : "No"
        }`
      );

      if (this.config.migration.singleUserId) {
        console.log(
          `🎯 Migrating only for user ID: ${this.config.migration.singleUserId}`
        );
      }
      console.log(`${"=".repeat(60)}\n`);

      // Process in batches
      const batchSize = this.config.migration.batchSize;
      const totalBatches = Math.ceil(followerData.length / batchSize);

      for (let i = 0; i < followerData.length; i += batchSize) {
        const batch = followerData.slice(i, i + batchSize);
        const batchNumber = Math.floor(i / batchSize) + 1;

        console.log(
          `\n📦 Processing batch ${batchNumber}/${totalBatches} (records ${
            i + 1
          } to ${Math.min(i + batchSize, followerData.length)})`
        );

        const result = await this.migrateBatch(batch, userIdMap, batchNumber);

        this.migrationLog.successful += result.successful;
        this.migrationLog.failed += result.failed;
        this.migrationLog.skipped += result.skipped;
        this.migrationLog.duplicates += result.duplicates;

        // Progress indicator
        const progress = (
          ((i + batchSize) / followerData.length) *
          100
        ).toFixed(1);
        console.log(`📊 Progress: ${Math.min(progress, 100)}%`);

        // Add brief pause between batches to avoid rate limiting
        if (
          !this.config.migration.dryRun &&
          i + batchSize < followerData.length
        ) {
          await new Promise((resolve) => setTimeout(resolve, 1000));
        }
      }

      // Calculate statistics
      const totalBatchTime = this.migrationLog.batches.reduce(
        (sum, batch) => sum + (batch.duration || 0),
        0
      );
      this.migrationLog.statistics.averageBatchTime =
        totalBatchTime / this.migrationLog.batches.length;

      this.migrationLog.endTime = new Date().toISOString();

      // Save migration log
      await this.saveMigrationLog();

      // Print summary
      this.printSummary();
    } catch (error) {
      console.error("💥 Migration failed:", error.message);
      this.migrationLog.errors.push(`Migration failed: ${error.message}`);
      this.migrationLog.endTime = new Date().toISOString();
      await this.saveMigrationLog();
      throw error;
    } finally {
      await this.cleanup();
    }
  }

  async saveMigrationLog() {
    try {
      const logPath = path.join(process.cwd(), this.config.migration.logFile);

      // Convert Set to Array for JSON serialization
      const logToSave = {
        ...this.migrationLog,
        statistics: {
          ...this.migrationLog.statistics,
          usersMigrated: Array.from(this.migrationLog.statistics.usersMigrated),
        },
      };

      fs.writeFileSync(logPath, JSON.stringify(logToSave, null, 2));
      console.log(`📄 Migration log saved to: ${logPath}`);

      // Also create a summary CSV for easy audit
      const csvPath = logPath.replace(".json", "-audit.csv");
      this.saveCsvAudit(csvPath);
    } catch (error) {
      console.error("❌ Failed to save migration log:", error.message);
    }
  }

  saveCsvAudit(csvPath) {
    try {
      const csvLines = [
        "Record_ID,Follower_MySQL_ID,Follower_In_MySQL,Follower_In_Supabase,Following_MySQL_ID,Following_In_MySQL,Following_In_Supabase,Migrated,Status,Error",
      ];

      // Add successful records
      this.migrationLog.successfulRecords.forEach((record) => {
        csvLines.push(
          [
            record.originalRecord.id,
            record.followerStatus.mysql_user_id,
            record.followerStatus.exists_in_mysql ? "YES" : "NO",
            record.followerStatus.exists_in_supabase ? "YES" : "NO",
            record.followingStatus.mysql_user_id,
            record.followingStatus.exists_in_mysql ? "YES" : "NO",
            record.followingStatus.exists_in_supabase ? "YES" : "NO",
            record.migrated ? "YES" : "NO",
            "SUCCESS",
            "",
          ].join(",")
        );
      });

      // Add failed records
      this.migrationLog.failedRecords.forEach((record) => {
        csvLines.push(
          [
            record.originalRecord.id,
            record.followerStatus.mysql_user_id,
            record.followerStatus.exists_in_mysql ? "YES" : "NO",
            record.followerStatus.exists_in_supabase ? "YES" : "NO",
            record.followingStatus.mysql_user_id,
            record.followingStatus.exists_in_mysql ? "YES" : "NO",
            record.followingStatus.exists_in_supabase ? "YES" : "NO",
            "NO",
            "FAILED",
            `"${record.error.replace(/"/g, '""')}"`,
          ].join(",")
        );
      });

      // Add duplicate records
      this.migrationLog.duplicateRecords.forEach((record) => {
        csvLines.push(
          [
            record.originalRecord.id,
            record.followerStatus.mysql_user_id,
            record.followerStatus.exists_in_mysql ? "YES" : "NO",
            record.followerStatus.exists_in_supabase ? "YES" : "NO",
            record.followingStatus.mysql_user_id,
            record.followingStatus.exists_in_mysql ? "YES" : "NO",
            record.followingStatus.exists_in_supabase ? "YES" : "NO",
            "NO",
            "DUPLICATE",
            `"${record.skip_reason}"`,
          ].join(",")
        );
      });

      fs.writeFileSync(csvPath, csvLines.join("\n"));
      console.log(`📊 CSV audit file saved to: ${csvPath}`);
    } catch (error) {
      console.error("⚠️ Failed to save CSV audit:", error.message);
    }
  }

  printSummary() {
    console.log("\n" + "=".repeat(60));
    console.log("📊 MIGRATION SUMMARY");
    console.log("=".repeat(60));
    console.log(`Total Records: ${this.migrationLog.totalRecords}`);
    console.log(`✅ Successful: ${this.migrationLog.successful}`);
    console.log(`❌ Failed: ${this.migrationLog.failed}`);
    console.log(`⏭️  Skipped (Duplicates): ${this.migrationLog.duplicates}`);
    console.log(
      `📝 Mode: ${this.config.migration.dryRun ? "DRY RUN" : "LIVE"}`
    );

    if (this.migrationLog.startTime && this.migrationLog.endTime) {
      const duration =
        new Date(this.migrationLog.endTime) -
        new Date(this.migrationLog.startTime);
      const minutes = Math.floor(duration / 60000);
      const seconds = Math.floor((duration % 60000) / 1000);
      console.log(`⏱️  Duration: ${minutes}m ${seconds}s`);
    }

    if (this.migrationLog.batches.length > 0) {
      const avgBatchTime = (
        this.migrationLog.statistics.averageBatchTime / 1000
      ).toFixed(2);
      console.log(`⚡ Average Batch Time: ${avgBatchTime}s`);
      console.log(`📦 Total Batches: ${this.migrationLog.batches.length}`);
    }

    console.log(
      `👥 Unique Users Involved: ${this.migrationLog.statistics.usersMigrated.size}`
    );
    console.log(
      `🔗 Relationships Created: ${this.migrationLog.statistics.relationshipsCreated}`
    );

    if (this.migrationLog.successful > 0) {
      console.log(
        `\n✅ Successful records with audit details in: ${this.config.migration.logFile}`
      );
      console.log(
        `   Total successful records: ${this.migrationLog.successfulRecords.length}`
      );
    }

    if (this.migrationLog.failed > 0) {
      console.log(
        `\n❌ Failed records with audit details in: ${this.config.migration.logFile}`
      );
      console.log(
        `   Total failed records: ${this.migrationLog.failedRecords.length}`
      );

      // Analyze failure reasons
      const failuresByReason = {};
      this.migrationLog.failedRecords.forEach((record) => {
        const reason = record.error.includes("not found in MySQL or Supabase")
          ? "User not found in MySQL or Supabase"
          : record.error.includes("exists in MySQL but not migrated")
          ? "User exists in MySQL but not migrated to Supabase"
          : "Other";
        failuresByReason[reason] = (failuresByReason[reason] || 0) + 1;
      });

      console.log(`\n   Failure breakdown:`);
      Object.entries(failuresByReason).forEach(([reason, count]) => {
        console.log(`   • ${reason}: ${count}`);
      });
    }

    if (this.migrationLog.duplicates > 0) {
      console.log(
        `\n⏭️  Duplicate records with audit details in: ${this.config.migration.logFile}`
      );
      console.log(
        `   Total duplicate records: ${this.migrationLog.duplicateRecords.length}`
      );
    }

    if (this.migrationLog.errors.length > 0) {
      console.log(`\n⚠️  Errors encountered:`);
      this.migrationLog.errors.forEach((error, index) => {
        console.log(`   ${index + 1}. ${error}`);
      });
    }

    console.log("=".repeat(60));

    // Success rate
    if (this.migrationLog.totalRecords > 0) {
      const successRate = (
        (this.migrationLog.successful / this.migrationLog.totalRecords) *
        100
      ).toFixed(2);
      console.log(`\n📈 Success Rate: ${successRate}%`);
    }

    console.log(`\n📋 Audit files generated:`);
    console.log(`   • JSON: ${this.config.migration.logFile}`);
    console.log(
      `   • CSV:  ${this.config.migration.logFile.replace(
        ".json",
        "-audit.csv"
      )}`
    );

    console.log("\n");
  }

  async cleanup() {
    try {
      if (this.mysqlConn) {
        await this.mysqlConn.end();
      }
      console.log("🔚 Database connections closed");
    } catch (error) {
      console.error("Error during cleanup:", error.message);
    }
  }
}

// Command line interface
function parseArguments() {
  const args = process.argv.slice(2);
  const options = {
    dryRun: false,
    singleUserId: null,
    batchSize: null,
    skipDuplicates: null,
    continueOnError: null,
    help: false,
    testConnection: false,
  };

  for (let i = 0; i < args.length; i++) {
    switch (args[i]) {
      case "--dry-run":
      case "-d":
        options.dryRun = true;
        break;
      case "--user-id":
      case "-u":
        if (args[i + 1]) {
          options.singleUserId = args[i + 1];
          i++; // Skip next argument
        }
        break;
      case "--batch-size":
      case "-b":
        if (args[i + 1]) {
          options.batchSize = parseInt(args[i + 1], 10);
          i++;
        }
        break;
      case "--skip-duplicates":
      case "-s":
        options.skipDuplicates = true;
        break;
      case "--no-skip-duplicates":
        options.skipDuplicates = false;
        break;
      case "--continue-on-error":
      case "-c":
        options.continueOnError = true;
        break;
      case "--no-continue-on-error":
        options.continueOnError = false;
        break;
      case "--test-connection":
      case "-t":
        options.testConnection = true;
        break;
      case "--help":
      case "-h":
        options.help = true;
        break;
      default:
        console.warn(`⚠️  Unknown argument: ${args[i]}`);
    }
  }

  return options;
}

function printHelp() {
  console.log(`
${"=".repeat(60)}
📚 FOLLOWER MIGRATION SCRIPT - HELP
${"=".repeat(60)}

Usage: node migrate-followers.js [options]

Options:
  --dry-run, -d              Run in dry-run mode (no actual changes)
  --user-id <id>, -u <id>    Migrate followers for a specific user ID only
  --batch-size <n>, -b <n>   Number of records to process per batch (default: 100)
  --skip-duplicates, -s      Skip records that already exist (default: true)
  --no-skip-duplicates       Don't skip duplicates, attempt to insert all
  --continue-on-error, -c    Continue migration even if batches fail (default: true)
  --no-continue-on-error     Stop migration on first batch error
  --test-connection, -t      Test database connections and exit
  --help, -h                 Show this help message

Examples:
  # Test database connections
  node migrate-followers.js --test-connection

  # Dry run for all users
  node migrate-followers.js --dry-run

  # Migrate only followers for user ID 12345
  node migrate-followers.js --user-id 12345

  # Migrate with custom batch size
  node migrate-followers.js --batch-size 50

  # Migrate single user in dry-run mode
  node migrate-followers.js --user-id 12345 --dry-run

  # Live migration with all options
  node migrate-followers.js --user-id 12345 --batch-size 50 --skip-duplicates

  # Stop on first error
  node migrate-followers.js --no-continue-on-error

${"=".repeat(60)}
  `);
}

// Main execution
async function main() {
  const cliOptions = parseArguments();

  // Show help if requested
  if (cliOptions.help) {
    printHelp();
    process.exit(0);
  }

  // Test connection if requested
  if (cliOptions.testConnection) {
    console.log("\n🔍 Testing database connections...\n");
    const migration = new FollowerMigration(config);
    try {
      await migration.initialize();
      console.log("\n✅ All connections successful!\n");
      console.log("Connection details:");
      console.log(`  MySQL: ${config.mysql.host}:${config.mysql.port}`);
      console.log(`  Database: ${config.mysql.database}`);
      console.log(`  Supabase: ${config.supabase.url}`);
      console.log(
        "\n💡 You can now run the migration without --test-connection flag\n"
      );
      await migration.cleanup();
      process.exit(0);
    } catch (error) {
      console.error("\n❌ Connection test failed!\n");
      console.error("Error details:", error.message);
      console.error("\nPlease check:");
      console.error("  1. MySQL server is running and accessible");
      console.error(
        "  2. Firewall allows connections to port",
        config.mysql.port
      );
      console.error("  3. Credentials are correct");
      console.error("  4. SSL configuration is valid");
      console.error(
        "\nFor VPN/proxy users: Ensure your connection allows outbound MySQL connections\n"
      );
      await migration.cleanup();
      process.exit(1);
    }
  }

  // Update config with CLI options
  if (cliOptions.dryRun !== null) {
    config.migration.dryRun = cliOptions.dryRun;
  }
  if (cliOptions.singleUserId !== null) {
    config.migration.singleUserId = cliOptions.singleUserId;
  }
  if (cliOptions.batchSize !== null) {
    config.migration.batchSize = cliOptions.batchSize;
  }
  if (cliOptions.skipDuplicates !== null) {
    config.migration.skipDuplicates = cliOptions.skipDuplicates;
  }
  if (cliOptions.continueOnError !== null) {
    config.migration.continueOnError = cliOptions.continueOnError;
  }

  console.log("\n🚀 Starting Follower Migration Script...\n");

  const migration = new FollowerMigration(config);
  await migration.runMigration();

  console.log("✨ Migration completed!\n");
}

// Run if called directly
if (require.main === module) {
  main().catch((error) => {
    console.error("\n💥 Fatal error:", error);
    console.error("\nStack trace:", error.stack);
    process.exit(1);
  });
}

module.exports = FollowerMigration;
