# Browser Sandbox with LLM Integration

A full-stack application that allows users to read articles, interact with an LLM about the content, and browse links in a sandboxed environment while logging all interactions.

## Features

- **Article Viewer**: Toggle-able panel displaying article content
- **LLM Chat Interface**: Ask questions about the article using OpenAI's GPT-4
- **Sandboxed Browser**: Click on LLM-provided links and browse safely
- **Comprehensive Logging**: All interactions stored in SQLite database
  - User messages
  - LLM responses
  - Browser navigation and actions

## Architecture

### Backend (Node.js/Express)
- RESTful API for chat and logging
- SQLite database for persistent storage
- OpenAI API integration
- CORS-enabled for local development

### Frontend (React)
- Article display panel with toggle
- Real-time chat interface
- Sandboxed iframe browser
- Responsive design

### Database Schema
- **sessions**: Track browsing sessions
- **chat_messages**: Log all LLM conversations
- **browser_actions**: Record all sandbox interactions

## Setup Instructions

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn
- OpenAI API key

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file (copy from `.env.example`):
```bash
cp .env.example .env
```

4. Add your OpenAI API key to `.env`:
```
OPENAI_API_KEY=sk-your-api-key-here
PORT=3001
```

5. Start the backend server:
```bash
npm run dev
```

The backend will run on `http://localhost:3001`

### Frontend Setup

1. Open a new terminal and navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Start the React development server:
```bash
npm start
```

The frontend will open automatically at `http://localhost:3000`

## Usage

1. **Start Both Servers**: Make sure both backend (port 3001) and frontend (port 3000) are running

2. **View Article**: The article is displayed on the left side by default. Use the "Hide/Show Article" button to toggle visibility

3. **Chat with LLM**: Type questions about the article in the chat input at the bottom of the middle section

4. **Browse Links**: When the LLM provides links, click them to open in the sandboxed browser below

5. **View Logs**: All interactions are automatically logged to `backend/interactions.db`

## Customizing the Article

To use your own article, edit `frontend/src/App.js` and modify the `SAMPLE_ARTICLE` object:

```javascript
const SAMPLE_ARTICLE = {
  title: "Your Article Title",
  content: `
    <p>Your article content here...</p>
    <p>Supports HTML formatting</p>
  `
};
```

## Database Queries

To view logged data, you can query the SQLite database directly:

```bash
cd backend
sqlite3 interactions.db

# View all sessions
SELECT * FROM sessions;

# View chat messages for a session
SELECT * FROM chat_messages WHERE session_id = 'your-session-id';

# View browser actions
SELECT * FROM browser_actions WHERE session_id = 'your-session-id';
```

## API Endpoints

### Backend API

- `POST /api/sessions` - Create a new session
- `GET /api/sessions` - Get all sessions
- `GET /api/sessions/:sessionId` - Get session history
- `POST /api/chat` - Send a message to the LLM
- `POST /api/log-action` - Log a browser action
- `GET /health` - Health check

## Security Considerations

1. **Sandbox Attributes**: The iframe uses `sandbox` attribute with limited permissions
2. **API Key Security**: Never expose your OpenAI API key in the frontend
3. **CORS**: Configured for local development only
4. **Content Security**: Consider implementing a proxy for external URLs in production

## Future Enhancements

- [ ] Add authentication system
- [ ] Implement proxy server for safer external URL loading
- [ ] Add export functionality for interaction logs
- [ ] Support multiple articles
- [ ] Add real-time collaboration features
- [ ] Implement more granular browser action tracking
- [ ] Add analytics dashboard

## Troubleshooting

### Backend won't start
- Check if port 3001 is already in use
- Verify your OpenAI API key is valid
- Check Node.js version (should be v16+)

### Frontend can't connect to backend
- Ensure backend is running on port 3001
- Check browser console for CORS errors
- Verify proxy setting in `frontend/package.json`

### Chat not working
- Verify OpenAI API key is set correctly
- Check backend logs for errors
- Ensure you have sufficient OpenAI API credits

## License

MIT
