import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const dbDir = path.join(__dirname, '../../data');
const dbPath = path.join(dbDir, 'sequences.db');

// Ensure data directory exists
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

export const db: Database.Database = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Initialize database schema
export function initializeDatabase() {
  // Email Templates table
  db.exec(`
    CREATE TABLE IF NOT EXISTS email_templates (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      subject TEXT NOT NULL,
      body TEXT NOT NULL,
      merge_fields TEXT, -- JSON array of merge field definitions
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

  // Sequences table
  db.exec(`
    CREATE TABLE IF NOT EXISTS sequences (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      status TEXT NOT NULL DEFAULT 'draft', -- draft, active, paused, completed
      entry_criteria TEXT, -- JSON object with criteria rules
      exit_criteria TEXT, -- JSON object with exit rules
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

  // Sequence Steps table
  db.exec(`
    CREATE TABLE IF NOT EXISTS sequence_steps (
      id TEXT PRIMARY KEY,
      sequence_id TEXT NOT NULL,
      step_order INTEGER NOT NULL,
      email_template_id TEXT NOT NULL,
      delay_days INTEGER NOT NULL DEFAULT 0,
      delay_hours INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (sequence_id) REFERENCES sequences(id) ON DELETE CASCADE,
      FOREIGN KEY (email_template_id) REFERENCES email_templates(id)
    )
  `);

  // Create index for faster step ordering queries
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_sequence_steps_order
    ON sequence_steps(sequence_id, step_order)
  `);

  // Sequence Contacts table (tracks contacts enrolled in sequences)
  db.exec(`
    CREATE TABLE IF NOT EXISTS sequence_contacts (
      id TEXT PRIMARY KEY,
      sequence_id TEXT NOT NULL,
      attio_record_id TEXT NOT NULL,
      attio_object_type TEXT NOT NULL, -- e.g., 'people', 'companies'
      current_step INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'active', -- active, completed, exited, paused
      enrolled_at TEXT NOT NULL,
      last_email_sent_at TEXT,
      next_email_scheduled_at TEXT,
      exit_reason TEXT,
      exited_at TEXT,
      metadata TEXT, -- JSON object for additional tracking data
      FOREIGN KEY (sequence_id) REFERENCES sequences(id) ON DELETE CASCADE,
      UNIQUE(sequence_id, attio_record_id)
    )
  `);

  // Create indexes for faster queries
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_sequence_contacts_status
    ON sequence_contacts(sequence_id, status)
  `);

  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_sequence_contacts_scheduled
    ON sequence_contacts(next_email_scheduled_at)
    WHERE status = 'active' AND next_email_scheduled_at IS NOT NULL
  `);

  // Email Events table (tracks email delivery, opens, clicks, replies)
  db.exec(`
    CREATE TABLE IF NOT EXISTS email_events (
      id TEXT PRIMARY KEY,
      sequence_contact_id TEXT NOT NULL,
      resend_email_id TEXT,
      event_type TEXT NOT NULL, -- sent, delivered, opened, clicked, replied, bounced, complained
      event_data TEXT, -- JSON object with event details
      created_at TEXT NOT NULL,
      FOREIGN KEY (sequence_contact_id) REFERENCES sequence_contacts(id) ON DELETE CASCADE
    )
  `);

  // Create index for faster event queries
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_email_events_contact
    ON email_events(sequence_contact_id, event_type, created_at)
  `);

  // Attribute Changes table (tracks Attio attribute changes for exit criteria)
  db.exec(`
    CREATE TABLE IF NOT EXISTS attribute_changes (
      id TEXT PRIMARY KEY,
      attio_record_id TEXT NOT NULL,
      attribute_slug TEXT NOT NULL,
      old_value TEXT,
      new_value TEXT,
      changed_at TEXT NOT NULL
    )
  `);

  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_attribute_changes_record
    ON attribute_changes(attio_record_id, attribute_slug, changed_at)
  `);

  console.log('Database initialized successfully');
}

// Initialize on import
initializeDatabase();
