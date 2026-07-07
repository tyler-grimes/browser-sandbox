require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const OpenAI = require('openai');
const { dbHelpers } = require('./database');
const { proxyUrl } = require('./proxy');

const app = express();
const PORT = process.env.PORT || 3001;

// Initialize OpenAI
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

// API Routes

// Create a new session
app.post('/api/sessions', async (req, res) => {
  try {
    const { sessionId, articleTitle } = req.body;
    await dbHelpers.createSession(sessionId, articleTitle);
    res.json({ success: true, sessionId });
  } catch (error) {
    console.error('Error creating session:', error);
    res.status(500).json({ error: 'Failed to create session' });
  }
});

// Get all sessions
app.get('/api/sessions', async (req, res) => {
  try {
    const sessions = await dbHelpers.getAllSessions();
    res.json(sessions);
  } catch (error) {
    console.error('Error fetching sessions:', error);
    res.status(500).json({ error: 'Failed to fetch sessions' });
  }
});

// Get session history
app.get('/api/sessions/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const history = await dbHelpers.getSessionHistory(sessionId);
    res.json(history);
  } catch (error) {
    console.error('Error fetching session history:', error);
    res.status(500).json({ error: 'Failed to fetch session history' });
  }
});

// Chat endpoint - handles LLM interactions
app.post('/api/chat', async (req, res) => {
  try {
    const { sessionId, message, articleContent, chatHistory } = req.body;

    // Log user message
    await dbHelpers.logChatMessage(sessionId, 'user', message);

    // Prepare messages for OpenAI
    const messages = [
      {
        role: 'system',
        content: `You are a helpful assistant analyzing an article. Here is the article content:\n\n${articleContent}\n\nAnswer questions about this article. If you provide links or references, make sure they are relevant and accurate.`
      },
      ...chatHistory.map(msg => ({
        role: msg.role,
        content: msg.content
      })),
      {
        role: 'user',
        content: message
      }
    ];

    // Call OpenAI API
    const completion = await openai.chat.completions.create({
      model: 'gpt-4',
      messages: messages,
      temperature: 0.7,
      max_tokens: 1000
    });

    const assistantMessage = completion.choices[0].message.content;

    // Log assistant message
    await dbHelpers.logChatMessage(sessionId, 'assistant', assistantMessage);

    res.json({
      message: assistantMessage,
      usage: completion.usage
    });
  } catch (error) {
    console.error('Error in chat endpoint:', error);
    res.status(500).json({ error: 'Failed to process chat message' });
  }
});

// Log browser action
app.post('/api/log-action', async (req, res) => {
  try {
    const { sessionId, actionType, url, details } = req.body;
    await dbHelpers.logBrowserAction(sessionId, actionType, url, details);
    res.json({ success: true });
  } catch (error) {
    console.error('Error logging browser action:', error);
    res.status(500).json({ error: 'Failed to log browser action' });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Admin API - Get all data (sessions, messages, actions)
app.get('/api/admin/all-data', async (req, res) => {
  try {
    const { db } = require('./database');

    const sessions = await new Promise((resolve, reject) => {
      db.all('SELECT * FROM sessions ORDER BY started_at DESC', (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });

    const messages = await new Promise((resolve, reject) => {
      db.all('SELECT * FROM chat_messages ORDER BY timestamp DESC', (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });

    const actions = await new Promise((resolve, reject) => {
      db.all('SELECT * FROM browser_actions ORDER BY timestamp DESC', (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });

    res.json({
      sessions,
      messages,
      actions
    });
  } catch (error) {
    console.error('Error fetching admin data:', error);
    res.status(500).json({ error: 'Failed to fetch admin data' });
  }
});

// Admin API - Get session details
app.get('/api/admin/session/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { db } = require('./database');

    const messages = await new Promise((resolve, reject) => {
      db.all(
        'SELECT * FROM chat_messages WHERE session_id = ? ORDER BY timestamp',
        [sessionId],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });

    const actions = await new Promise((resolve, reject) => {
      db.all(
        'SELECT * FROM browser_actions WHERE session_id = ? ORDER BY timestamp',
        [sessionId],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });

    res.json({ messages, actions });
  } catch (error) {
    console.error('Error fetching session details:', error);
    res.status(500).json({ error: 'Failed to fetch session details' });
  }
});

// Proxy endpoint for loading external websites
app.get('/api/proxy', async (req, res) => {
  try {
    const { url } = req.query;
    console.log('Proxy endpoint called with URL:', url);

    if (!url) {
      return res.status(400).send(`
        <html>
          <body style="font-family: Arial; padding: 40px; text-align: center;">
            <h2>No URL provided</h2>
            <p>Please provide a URL to proxy.</p>
          </body>
        </html>
      `);
    }

    // Validate URL
    try {
      new URL(url);
    } catch {
      return res.status(400).send(`
        <html>
          <body style="font-family: Arial; padding: 40px; text-align: center;">
            <h2>Invalid URL</h2>
            <p>The provided URL is not valid.</p>
          </body>
        </html>
      `);
    }

    const result = await proxyUrl(url);

    if (result.success) {
      res.setHeader('Content-Type', result.contentType);
      res.setHeader('X-Frame-Options', 'ALLOWALL');
      res.setHeader('Content-Security-Policy', '');
      res.send(result.html);
    } else {
      res.status(500).send(`
        <html>
          <body style="font-family: Arial; padding: 40px; text-align: center; background: #f5f5f5;">
            <div style="background: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); max-width: 600px; margin: 0 auto;">
              <h2 style="color: #e74c3c;">⚠️ Unable to Load Website</h2>
              <p style="color: #555; line-height: 1.6;">
                The website <strong>${url}</strong> could not be loaded in the sandbox.
              </p>
              <p style="color: #777; font-size: 0.9rem;">
                Error: ${result.error}
              </p>
              <hr style="margin: 20px 0; border: none; border-top: 1px solid #ddd;">
              <p style="color: #555;">
                <a href="${url}" target="_blank" style="color: #3498db; text-decoration: none; font-weight: bold;">
                  🔗 Open in New Tab Instead
                </a>
              </p>
              <p style="color: #999; font-size: 0.85rem; margin-top: 20px;">
                Some websites prevent embedding for security reasons.
              </p>
            </div>
          </body>
        </html>
      `);
    }
  } catch (error) {
    console.error('Proxy endpoint error:', error);
    res.status(500).send(`
      <html>
        <body style="font-family: Arial; padding: 40px; text-align: center;">
          <h2>Proxy Error</h2>
          <p>An error occurred while trying to fetch the website.</p>
        </body>
      </html>
    `);
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Make sure to set OPENAI_API_KEY in .env file`);
});
