const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Initialize SQLite database
const dbPath = path.join(__dirname, 'interactions.db');
const db = new sqlite3.Database(dbPath);

// Create tables for logging
db.serialize(() => {
  // Sessions table - tracks individual browsing sessions
  db.run(`
    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT UNIQUE NOT NULL,
      article_title TEXT,
      started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      ended_at DATETIME
    )
  `);

  // Chat messages table - logs all LLM interactions
  db.run(`
    CREATE TABLE IF NOT EXISTS chat_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (session_id) REFERENCES sessions(session_id)
    )
  `);

  // Browser actions table - logs all sandbox browser interactions
  db.run(`
    CREATE TABLE IF NOT EXISTS browser_actions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      action_type TEXT NOT NULL,
      url TEXT,
      details TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (session_id) REFERENCES sessions(session_id)
    )
  `);
});

// Database helper functions
const dbHelpers = {
  // Create a new session
  createSession: (sessionId, articleTitle) => {
    return new Promise((resolve, reject) => {
      db.run(
        'INSERT OR IGNORE INTO sessions (session_id, article_title) VALUES (?, ?)',
        [sessionId, articleTitle],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });
  },

  // Log a chat message
  logChatMessage: (sessionId, role, content) => {
    return new Promise((resolve, reject) => {
      db.run(
        'INSERT INTO chat_messages (session_id, role, content) VALUES (?, ?, ?)',
        [sessionId, role, content],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });
  },

  // Log a browser action
  logBrowserAction: (sessionId, actionType, url, details) => {
    return new Promise((resolve, reject) => {
      db.run(
        'INSERT INTO browser_actions (session_id, action_type, url, details) VALUES (?, ?, ?, ?)',
        [sessionId, actionType, url, JSON.stringify(details)],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });
  },

  // Get session history
  getSessionHistory: (sessionId) => {
    return new Promise((resolve, reject) => {
      db.all(
        `SELECT
          (SELECT json_group_array(json_object('role', role, 'content', content, 'timestamp', timestamp))
           FROM chat_messages WHERE session_id = ?) as messages,
          (SELECT json_group_array(json_object('action_type', action_type, 'url', url, 'details', details, 'timestamp', timestamp))
           FROM browser_actions WHERE session_id = ?) as actions`,
        [sessionId, sessionId],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows[0]);
        }
      );
    });
  },

  // Get all sessions
  getAllSessions: () => {
    return new Promise((resolve, reject) => {
      db.all(
        'SELECT * FROM sessions ORDER BY started_at DESC',
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });
  }
};

module.exports = { db, dbHelpers };
