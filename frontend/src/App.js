import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';
import ArticlePanel from './components/ArticlePanel';
import ChatSection from './components/ChatSection';
import BrowserSandbox from './components/BrowserSandbox';

// Sample article - replace with your actual article content
const SAMPLE_ARTICLE = {
  title: "Understanding Web Security",
  content: `
    <p>Web security is a critical aspect of modern web development. It encompasses various practices and technologies designed to protect web applications and their users from threats.</p>

    <p>Some key concepts in web security include:</p>
    <ul>
      <li><strong>Authentication:</strong> Verifying the identity of users</li>
      <li><strong>Authorization:</strong> Controlling access to resources</li>
      <li><strong>Encryption:</strong> Protecting data in transit and at rest</li>
      <li><strong>Input Validation:</strong> Preventing injection attacks</li>
    </ul>

    <p>Cross-Site Scripting (XSS) and Cross-Site Request Forgery (CSRF) are two common vulnerabilities that developers must guard against. Regular security audits and staying updated with the latest security patches are essential practices.</p>

    <p>Content Security Policy (CSP) is a powerful tool that helps prevent XSS attacks by controlling which resources can be loaded and executed on a web page.</p>
  `
};

function App() {
  const [showArticle, setShowArticle] = useState(true);
  const [sessionId] = useState(() => `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`);
  const [browserUrl, setBrowserUrl] = useState('');
  const [article] = useState(SAMPLE_ARTICLE);

  useEffect(() => {
    // Initialize session
    const initSession = async () => {
      try {
        await axios.post('/api/sessions', {
          sessionId,
          articleTitle: article.title
        });
      } catch (error) {
        console.error('Error initializing session:', error);
      }
    };

    initSession();
  }, [sessionId, article.title]);

  const handleLinkClick = (url) => {
    console.log('handleLinkClick called with:', url);
    setBrowserUrl(url);
  };

  return (
    <div className="App">
      <header className="header">
        <h1>Browser Sandbox</h1>
        <div className="header-controls">
          <span className="session-info">Session: {sessionId.substring(0, 20)}...</span>
          <button
            className={`toggle-btn ${showArticle ? 'active' : ''}`}
            onClick={() => setShowArticle(!showArticle)}
          >
            {showArticle ? 'Hide' : 'Show'} Article
          </button>
        </div>
      </header>

      <div className="main-content">
        <ArticlePanel isVisible={showArticle} article={article} />

        <div className="interaction-panel">
          <ChatSection
            sessionId={sessionId}
            article={article}
            onLinkClick={handleLinkClick}
          />
          <BrowserSandbox
            sessionId={sessionId}
            initialUrl={browserUrl}
          />
        </div>
      </div>
    </div>
  );
}

export default App;
