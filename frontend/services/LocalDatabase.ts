import * as SQLite from 'expo-sqlite';
import * as SecureStore from 'expo-secure-store';

let db: SQLite.SQLiteDatabase;

export const initDB = async () => {
  db = await SQLite.openDatabaseAsync('ai_secretary_local.db');
  
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    
    CREATE TABLE IF NOT EXISTS emails (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sender TEXT NOT NULL,
      subject TEXT NOT NULL,
      body TEXT NOT NULL,
      timestamp INTEGER NOT NULL,
      read INTEGER DEFAULT 0,
      summary TEXT,
      priority TEXT DEFAULT 'medium',
      folder TEXT DEFAULT 'inbox'
    );
    
    CREATE TABLE IF NOT EXISTS calendar_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      start_time INTEGER NOT NULL,
      end_time INTEGER NOT NULL,
      location TEXT,
      attendees TEXT,
      reminder INTEGER DEFAULT 0
    );
    
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      status TEXT DEFAULT 'pending',
      priority TEXT DEFAULT 'medium',
      due_date INTEGER,
      completed_at INTEGER,
      created_at INTEGER NOT NULL
    );
    
    CREATE TABLE IF NOT EXISTS notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      voice_note_path TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
    
    CREATE TABLE IF NOT EXISTS contacts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT,
      phone TEXT,
      company TEXT,
      created_at INTEGER NOT NULL
    );
    
    CREATE INDEX IF NOT EXISTS idx_emails_timestamp ON emails(timestamp DESC);
    CREATE INDEX IF NOT EXISTS idx_events_start ON calendar_events(start_time);
    CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
  `);
  
  console.log('✅ Local database initialized');
  return db;
};

export const getDB = () => {
  if (!db) throw new Error('Database not initialized');
  return db;
};

// Secure storage for sensitive data
export const secureStore = {
  set: async (key: string, value: string) => {
    await SecureStore.setItemAsync(key, value);
  },
  get: async (key: string) => {
    return await SecureStore.getItemAsync(key);
  },
  delete: async (key: string) => {
    await SecureStore.deleteItemAsync(key);
  },
};

// Sample data
export const seedSampleData = async () => {
  const db = getDB();
  const count = await db.getFirstAsync<{count: number}>('SELECT COUNT(*) as count FROM emails');
  
  if (count && count.count > 0) return;
  
  const now = Date.now();
  
  // Sample emails
  await db.runAsync(
    'INSERT INTO emails (sender, subject, body, timestamp, read, priority) VALUES (?, ?, ?, ?, ?, ?)',
    'john@company.com', 'Q1 Review', 'Please review the Q1 financials', now - 3600000, 0, 'high'
  );
  
  // Sample tasks
  await db.runAsync(
    'INSERT INTO tasks (title, description, status, priority, created_at) VALUES (?, ?, ?, ?, ?)',
    'Review Budget', 'Annual budget review', 'pending', 'high', now
  );
  
  // Sample calendar
  await db.runAsync(
    'INSERT INTO calendar_events (title, start_time, end_time, location) VALUES (?, ?, ?, ?)',
    'Board Meeting', now + 86400000, now + 90000000, 'Conference Room'
  );
  
  console.log('✅ Sample data seeded');
};
