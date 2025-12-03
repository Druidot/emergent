import { Platform } from 'react-native';\n\nlet SQLite: any;\nlet db: any = null;\n\n// Only import SQLite on native platforms\nif (Platform.OS !== 'web') {\n  SQLite = require('expo-sqlite');\n}

export const initDatabase = async () => {
  if (Platform.OS === 'web') {
    console.log('Database not available on web platform');
    return null;
  }
  
  try {
    db = await SQLite.openDatabaseAsync('ai_secretary.db');
    
    // Create tables
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS emails (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        sender TEXT NOT NULL,
        subject TEXT NOT NULL,
        body TEXT NOT NULL,
        timestamp TEXT NOT NULL,
        read INTEGER DEFAULT 0,
        summary TEXT,
        priority TEXT DEFAULT 'medium'
      );
      
      CREATE TABLE IF NOT EXISTS calendar_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        description TEXT,
        start_time TEXT NOT NULL,
        end_time TEXT NOT NULL,
        location TEXT,
        attendees TEXT,
        created_at TEXT NOT NULL
      );
      
      CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        description TEXT,
        status TEXT DEFAULT 'pending',
        priority TEXT DEFAULT 'medium',
        due_date TEXT,
        created_at TEXT NOT NULL
      );
      
      CREATE TABLE IF NOT EXISTS chat_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        message TEXT NOT NULL,
        response TEXT,
        timestamp TEXT NOT NULL,
        action_type TEXT
      );
    `);
    
    console.log('✅ Database initialized successfully');
    return db;
  } catch (error) {
    console.error('❌ Database initialization error:', error);
    throw error;
  }
};

export const getDatabase = () => {
  if (Platform.OS === 'web') {
    throw new Error('Database not available on web platform. This app requires native mobile platform.');
  }
  if (!db) {
    throw new Error('Database not initialized. Call initDatabase first.');
  }
  return db;
};

export const seedInitialData = async () => {
  if (Platform.OS === 'web') {
    console.log('Seeding not available on web platform');
    return;
  }
  
  const database = getDatabase();
  
  // Check if data already exists
  const emailCount = await database.getFirstAsync<{ count: number }>('SELECT COUNT(*) as count FROM emails');
  if (emailCount && emailCount.count > 0) {
    console.log('✅ Data already seeded');
    return;
  }
  
  console.log('🌱 Seeding initial data...');
  
  // Seed emails
  const emails = [
    {
      sender: 'john.smith@company.com',
      subject: 'Q1 Budget Review Meeting',
      body: 'Hi, I wanted to discuss the Q1 budget allocations for our department. Can we schedule a meeting this week? I have some concerns about the marketing budget that I\'d like to address. Please let me know your availability.',
      timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      read: 0,
      priority: 'high'
    },
    {
      sender: 'sarah.johnson@partner.com',
      subject: 'Partnership Proposal',
      body: 'Dear CEO, I\'m reaching out to discuss a potential strategic partnership between our companies. We believe there\'s significant synergy in our products and markets. Would you be available for a call next week to explore this opportunity?',
      timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
      read: 0,
      priority: 'high'
    },
    {
      sender: 'hr@company.com',
      subject: 'New Hire Onboarding Schedule',
      body: 'The new hires for the engineering team will start on Monday. We\'ve prepared their onboarding schedule and orientation materials. Please find the attached schedule for your review.',
      timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
      read: 1,
      priority: 'medium'
    },
    {
      sender: 'finance@company.com',
      subject: 'Monthly Financial Report - November',
      body: 'Please find attached the monthly financial report for November. Revenue is up 15% compared to last month, and we\'re tracking well against our annual targets. Key highlights include strong performance in the APAC region.',
      timestamp: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(),
      read: 1,
      priority: 'medium'
    },
    {
      sender: 'marketing@company.com',
      subject: 'Campaign Performance Update',
      body: 'Our latest marketing campaign has exceeded expectations with a 25% increase in conversions. The social media engagement has been particularly strong. We\'d like to discuss scaling this campaign.',
      timestamp: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
      read: 0,
      priority: 'low'
    }
  ];
  
  for (const email of emails) {
    await database.runAsync(
      'INSERT INTO emails (sender, subject, body, timestamp, read, priority) VALUES (?, ?, ?, ?, ?, ?)',
      email.sender, email.subject, email.body, email.timestamp, email.read, email.priority
    );
  }
  
  // Seed calendar events
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const events = [
    {
      title: 'Executive Team Meeting',
      description: 'Weekly executive team sync to discuss company priorities and roadmap',
      start_time: new Date(today.getTime() + 9 * 60 * 60 * 1000).toISOString(),
      end_time: new Date(today.getTime() + 10 * 60 * 60 * 1000).toISOString(),
      location: 'Conference Room A',
      attendees: JSON.stringify(['cfo@company.com', 'cto@company.com', 'coo@company.com']),
      created_at: new Date().toISOString()
    },
    {
      title: 'Board Meeting',
      description: 'Quarterly board meeting to review financials and strategic initiatives',
      start_time: new Date(today.getTime() + 14 * 60 * 60 * 1000).toISOString(),
      end_time: new Date(today.getTime() + 16 * 60 * 60 * 1000).toISOString(),
      location: 'Virtual - Zoom',
      attendees: JSON.stringify(['board@company.com']),
      created_at: new Date().toISOString()
    },
    {
      title: 'Product Launch Review',
      description: 'Review progress on upcoming product launch',
      start_time: new Date(today.getTime() + 24 * 60 * 60 * 1000 + 10 * 60 * 60 * 1000).toISOString(),
      end_time: new Date(today.getTime() + 24 * 60 * 60 * 1000 + 11 * 60 * 60 * 1000).toISOString(),
      location: 'Conference Room B',
      attendees: JSON.stringify(['product@company.com', 'marketing@company.com']),
      created_at: new Date().toISOString()
    }
  ];
  
  for (const event of events) {
    await database.runAsync(
      'INSERT INTO calendar_events (title, description, start_time, end_time, location, attendees, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      event.title, event.description, event.start_time, event.end_time, event.location, event.attendees, event.created_at
    );
  }
  
  // Seed tasks
  const tasks = [
    {
      title: 'Review Q4 Performance Report',
      description: 'Analyze Q4 results and prepare insights for board meeting',
      status: 'pending',
      priority: 'high',
      created_at: new Date().toISOString()
    },
    {
      title: 'Approve Marketing Budget',
      description: 'Review and approve the proposed marketing budget for next quarter',
      status: 'pending',
      priority: 'high',
      created_at: new Date().toISOString()
    },
    {
      title: 'Interview Senior Engineer Candidates',
      description: 'Conduct final interviews for senior engineering positions',
      status: 'in_progress',
      priority: 'medium',
      created_at: new Date().toISOString()
    },
    {
      title: 'Sign Partnership Agreement',
      description: 'Review and sign the partnership agreement with TechCorp',
      status: 'pending',
      priority: 'high',
      created_at: new Date().toISOString()
    },
    {
      title: 'Prepare Investor Presentation',
      description: 'Create presentation for upcoming investor meeting',
      status: 'pending',
      priority: 'medium',
      created_at: new Date().toISOString()
    },
    {
      title: 'Update Company Vision Doc',
      description: 'Revise company vision document for 2025',
      status: 'completed',
      priority: 'low',
      created_at: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString()
    }
  ];
  
  for (const task of tasks) {
    await database.runAsync(
      'INSERT INTO tasks (title, description, status, priority, created_at) VALUES (?, ?, ?, ?, ?)',
      task.title, task.description, task.status, task.priority, task.created_at
    );
  }
  
  console.log('✅ Initial data seeded successfully');
};
