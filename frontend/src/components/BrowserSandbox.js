import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';

const BrowserSandbox = ({ sessionId, initialUrl }) => {
  const [currentUrl, setCurrentUrl] = useState(initialUrl || '');
  const iframeRef = useRef(null);
  const [proxyUrl, setProxyUrl] = useState('');
  const prevUrlRef = useRef('');

  useEffect(() => {
    // Only load if initialUrl is different from previous value
    if (initialUrl && initialUrl !== prevUrlRef.current) {
      console.log('Loading new URL from link click:', initialUrl);
      prevUrlRef.current = initialUrl;
      setCurrentUrl(initialUrl);
      loadUrl(initialUrl);
    }
  }, [initialUrl]);

  const loadUrl = async (url) => {
    if (!url) return;

    // Validate URL
    let validUrl = url;
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      validUrl = 'https://' + url;
    }

    console.log('loadUrl called with:', url);
    console.log('Valid URL:', validUrl);

    // Use proxy endpoint to load the URL
    const proxyEndpoint = `/api/proxy?url=${encodeURIComponent(validUrl)}`;
    console.log('Proxy endpoint:', proxyEndpoint);

    setProxyUrl(proxyEndpoint);
    setCurrentUrl(validUrl);

    // Log the navigation
    await logAction('navigation', validUrl, {
      type: 'user_initiated',
      from: currentUrl
    });
  };

  const logAction = async (actionType, url, details) => {
    try {
      await axios.post('/api/log-action', {
        sessionId,
        actionType,
        url,
        details
      });
    } catch (error) {
      console.error('Error logging action:', error);
    }
  };

  // Monitor iframe interactions
  useEffect(() => {
    const handleMessage = async (event) => {
      // Check if it's a sandbox link click
      if (event.data && event.data.type === 'sandbox-link-click') {
        await logAction('link_click_in_sandbox', event.data.url, {
          type: 'internal_navigation',
          from: currentUrl
        });
        // Optionally load the new URL in the sandbox
        // loadUrl(event.data.url);
      } else {
        // Log other iframe messages (filter out webpack messages)
        const data = event.data;
        if (data && typeof data === 'object' && data.type &&
            data.type !== 'webpackOk' && data.type !== 'webpackClose') {
          await logAction('iframe_interaction', currentUrl, {
            type: 'message',
            data: event.data
          });
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [currentUrl, sessionId]);

  // Track mouse clicks in sandbox
  const handleIframeClick = async () => {
    await logAction('click', currentUrl, {
      timestamp: new Date().toISOString()
    });
  };

  return (
    <div className="browser-section">
      <div className="browser-header">
        <span>URL:</span>
        <input
          type="text"
          className="browser-url"
          value={currentUrl}
          onChange={(e) => setCurrentUrl(e.target.value)}
          onKeyPress={(e) => {
            if (e.key === 'Enter') {
              loadUrl(currentUrl);
            }
          }}
          placeholder="Enter URL or click a link from chat"
        />
        <button
          className="toggle-btn"
          onClick={() => loadUrl(currentUrl)}
        >
          Load
        </button>
        {currentUrl && (
          <button
            className="toggle-btn"
            onClick={() => window.open(currentUrl, '_blank')}
            title="Open in new tab"
          >
            ↗
          </button>
        )}
      </div>
      <iframe
        ref={iframeRef}
        className="browser-frame"
        src={proxyUrl}
        sandbox="allow-same-origin allow-scripts allow-popups allow-forms"
        title="Browser Sandbox"
        onClick={handleIframeClick}
        onLoad={() => logAction('page_load', currentUrl, { success: true })}
      />
    </div>
  );
};

export default BrowserSandbox;
