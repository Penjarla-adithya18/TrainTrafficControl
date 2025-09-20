#!/bin/bash

# Database Backup Script for Railways AI System
# Runs automated backups with rotation

# Configuration
DB_NAME="railways_ai_db"
DB_USER="railway_user"
DB_HOST="postgres"
BACKUP_DIR="/backups"
DATE=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="${BACKUP_DIR}/railways_backup_${DATE}.sql"
LOG_FILE="${BACKUP_DIR}/backup_log.txt"

# Create backup directory if it doesn't exist
mkdir -p $BACKUP_DIR

# Function to log messages
log_message() {
    echo "$(date '+%Y-%m-%d %H:%M:%S') - $1" | tee -a $LOG_FILE
}

log_message "Starting database backup..."

# Create database dump
pg_dump -h $DB_HOST -U $DB_USER -d $DB_NAME > $BACKUP_FILE

if [ $? -eq 0 ]; then
    log_message "Backup completed successfully: $BACKUP_FILE"
    
    # Compress the backup
    gzip $BACKUP_FILE
    log_message "Backup compressed: ${BACKUP_FILE}.gz"
    
    # Remove backups older than 7 days
    find $BACKUP_DIR -name "railways_backup_*.sql.gz" -mtime +7 -delete
    log_message "Old backups cleaned up"
    
    # Log backup size
    BACKUP_SIZE=$(du -h "${BACKUP_FILE}.gz" | cut -f1)
    log_message "Backup size: $BACKUP_SIZE"
    
else
    log_message "ERROR: Backup failed!"
    exit 1
fi

log_message "Backup process completed"