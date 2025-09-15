const fs = require('fs');
const path = require('path');

// Ensure logs directory exists
const logsDir = path.join(__dirname, '../logs');
if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir, { recursive: true });
}

class Logger {
    constructor() {
        this.logFile = path.join(logsDir, `app-${new Date().toISOString().split('T')[0]}.log`);
    }

    formatMessage(level, message, meta = {}) {
        const timestamp = new Date().toISOString();
        const logEntry = {
            timestamp,
            level,
            message,
            ...meta
        };
        return JSON.stringify(logEntry);
    }

    writeLog(level, message, meta = {}) {
        const formattedMessage = this.formatMessage(level, message, meta);
        
        // Console output with colors
        const colors = {
            error: '\x1b[31m',
            warn: '\x1b[33m',
            info: '\x1b[36m',
            debug: '\x1b[37m',
            reset: '\x1b[0m'
        };
        
        console.log(`${colors[level] || colors.info}[${level.toUpperCase()}]${colors.reset} ${message}`, meta);
        
        // File output
        try {
            fs.appendFileSync(this.logFile, formattedMessage + '\n');
        } catch (error) {
            console.error('Failed to write to log file:', error.message);
        }
    }

    info(message, meta = {}) {
        this.writeLog('info', message, meta);
    }

    warn(message, meta = {}) {
        this.writeLog('warn', message, meta);
    }

    error(message, meta = {}) {
        this.writeLog('error', message, meta);
    }

    debug(message, meta = {}) {
        if (process.env.NODE_ENV === 'development') {
            this.writeLog('debug', message, meta);
        }
    }
}

const logger = new Logger();

module.exports = {
    logger
};
