// Enhanced ES module compatible winston logger with analytics
let winston, DailyRotateFile, path, fs;

// Dynamic imports for server-side only (Node.js, not Edge Runtime)
if (typeof window === 'undefined' && 
    typeof process !== 'undefined' && 
    process.versions?.node &&
    process.env.NEXT_RUNTIME !== 'edge') {
  try {
    winston = require('winston');
    DailyRotateFile = require('winston-daily-rotate-file');
    path = require('path');
    fs = require('fs');
  } catch (error) {
    console.warn('Winston dependencies not available:', error.message);
  }
}

// Helper functions for analysis
function generateRequestId() {
  return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

function categorizeError(error) {
  if (!error) return null;
  
  const message = error.message || error.toString();
  
  if (message.includes('invalid input syntax for type uuid')) return 'DATABASE_UUID_ERROR';
  if (message.includes('duplicate key')) return 'DATABASE_CONSTRAINT_ERROR';
  if (message.includes('foreign key')) return 'DATABASE_REFERENCE_ERROR';
  if (message.includes('Connection refused')) return 'DATABASE_CONNECTION_ERROR';
  if (message.includes('fetch')) return 'API_REQUEST_ERROR';
  if (message.includes('permission')) return 'AUTHORIZATION_ERROR';
  if (message.includes('validation')) return 'VALIDATION_ERROR';
  if (message.includes('timeout')) return 'TIMEOUT_ERROR';
  if (message.includes('Cannot find module')) return 'MODULE_NOT_FOUND';
  if (message.includes('worker thread')) return 'WORKER_THREAD_ERROR';
  
  return 'GENERAL_ERROR';
}

function getSeverity(level, meta) {
  if (level === 'error') {
    if (meta.error?.stack?.includes('Database')) return 'HIGH';
    if (meta.error?.stack?.includes('Auth')) return 'HIGH';
    if (meta.errorCategory === 'DATABASE_UUID_ERROR') return 'HIGH';
    return 'MEDIUM';
  }
  if (level === 'warn') return 'LOW';
  return 'INFO';
}

// Enhanced format for better analysis
function createAnalysisFormat() {
  return winston.format.printf(({ timestamp, level, message, ...meta }) => {
    const logEntry = {
      timestamp,
      level: level.toUpperCase(),
      message,
      ...meta,
      // Add analysis helpers
      session_id: meta.sessionId || 'unknown',
      user_id: meta.userId || 'anonymous',
      request_id: meta.requestId || generateRequestId(),
      component: meta.component || 'unknown',
      action: meta.action || 'unknown',
      // Performance tracking
      duration: meta.duration || null,
      memory_usage: process.memoryUsage().heapUsed,
      // Error categorization
      error_category: meta.errorCategory || categorizeError(meta.error),
      severity: meta.severity || getSeverity(level, meta),
      // Additional context
      environment: process.env.NODE_ENV || 'development',
      url: meta.url || null,
      method: meta.method || null,
      ip: meta.ip || null,
      userAgent: meta.userAgent || null
    };
    
    return JSON.stringify(logEntry, null, 0);
  });
}

// Create enhanced logger function
function createWinstonLogger() {
  if (typeof window !== 'undefined' || !winston || !DailyRotateFile || !path || !fs) {
    return null;
  }

  // Create logs directory if it doesn't exist
  const logDir = path.join(process.cwd(), 'logs');
  if (!fs.existsSync(logDir)) {
    fs.mkdirSync(logDir, { recursive: true });
  }

  const analysisFormat = createAnalysisFormat();

  // Enhanced transports with categorization
  const transports = [
    // General application logs
    new DailyRotateFile({
      filename: path.join(logDir, 'app-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      maxFiles: '14d',
      maxSize: '20m',
      format: analysisFormat
    }),
    
    // Error logs only
    new DailyRotateFile({
      filename: path.join(logDir, 'error-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      level: 'error',
      maxFiles: '30d',
      maxSize: '20m',
      format: analysisFormat
    }),
    
    // Database operation logs
    new DailyRotateFile({
      filename: path.join(logDir, 'database-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      maxFiles: '7d',
      maxSize: '10m',
      format: analysisFormat,
      // Only log database-related entries
      filter: (info) => info.component === 'database' || info.type === 'database'
    }),
    
    // Authentication logs
    new DailyRotateFile({
      filename: path.join(logDir, 'auth-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      maxFiles: '30d',
      maxSize: '5m',
      format: analysisFormat,
      filter: (info) => info.component === 'auth' || info.type === 'auth'
    }),
    
    // Performance logs
    new DailyRotateFile({
      filename: path.join(logDir, 'performance-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      maxFiles: '7d',
      maxSize: '10m',
      format: analysisFormat,
      filter: (info) => info.duration || info.component === 'performance'
    }),

    // API logs
    new DailyRotateFile({
      filename: path.join(logDir, 'api-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      maxFiles: '7d',
      maxSize: '15m',
      format: analysisFormat,
      filter: (info) => info.component === 'api' || info.url || info.method
    })
  ];

  // Create the logger
  const logger = winston.createLogger({
    level: process.env.LOG_LEVEL || 'info',
    transports
  });

  // Add console transport in development with pretty formatting
  if (process.env.NODE_ENV !== 'production') {
    logger.add(new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.printf(({ timestamp, level, message, component, action, userId, errorCategory, severity }) => {
          const prefix = component ? `[${component}]` : '';
          const userInfo = userId && userId !== 'anonymous' ? `(user: ${userId})` : '';
          const actionInfo = action && action !== 'unknown' ? `{${action}}` : '';
          const severityInfo = severity && severity !== 'INFO' ? `⚠️${severity}` : '';
          const categoryInfo = errorCategory ? `[${errorCategory}]` : '';
          return `${timestamp} ${level}: ${prefix}${actionInfo}${userInfo}${categoryInfo}${severityInfo} ${message}`;
        })
      )
    }));
  }

  return logger;
}

export default createWinstonLogger;
