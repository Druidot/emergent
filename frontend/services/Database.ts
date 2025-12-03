import * as SQLite from 'expo-sqlite';

let db: SQLite.SQLiteDatabase;

export const initDB = async () => {
  db = await SQLite.openDatabaseAsync('multilingual_notes.db');
  
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA secure_delete = ON;
    PRAGMA auto_vacuum = FULL;
    
    CREATE TABLE IF NOT EXISTS notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      language TEXT DEFAULT 'en-US',
      audio_path TEXT,
      audio_duration INTEGER,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      is_voice_note INTEGER DEFAULT 0
    );
    
    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      start_time INTEGER NOT NULL,
      end_time INTEGER NOT NULL,
      language TEXT DEFAULT 'en-US',
      reminder_enabled INTEGER DEFAULT 0,
      reminder_time INTEGER,
      location TEXT,
      created_at INTEGER NOT NULL
    );
    
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
    
    CREATE INDEX IF NOT EXISTS idx_notes_date ON notes(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_events_start ON events(start_time);
  `);
  
  // Set default language
  const lang = await db.getFirstAsync<{value: string}>('SELECT value FROM settings WHERE key = "language"');
  if (!lang) {
    await db.runAsync('INSERT INTO settings (key, value) VALUES (?, ?)', 'language', 'en-US');
  }
  
  console.log('✅ Database initialized');
  return db;
};

export const getDB = () => {
  if (!db) throw new Error('Database not initialized');
  return db;
};

export const getCurrentLanguage = async () => {
  const db = getDB();
  const result = await db.getFirstAsync<{value: string}>('SELECT value FROM settings WHERE key = "language"');
  return result?.value || 'en-US';
};

export const setCurrentLanguage = async (lang: string) => {
  const db = getDB();
  await db.runAsync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', 'language', lang);
};

export const seedSampleData = async () => {
  const db = getDB();
  const count = await db.getFirstAsync<{count: number}>('SELECT COUNT(*) as count FROM notes');
  if (count && count.count > 0) return;
  
  const now = Date.now();
  await db.runAsync(
    'INSERT INTO notes (title, content, language, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
    'Welcome', 'Welcome to Multilingual Notes app!', 'en-US', now, now
  );
};