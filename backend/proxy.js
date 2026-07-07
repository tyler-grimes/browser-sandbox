const axios = require('axios');

// Proxy middleware to fetch external URLs and strip frame-blocking headers
async function proxyUrl(url) {
  try {
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
      },
      maxRedirects: 5,
      timeout: 10000,
      validateStatus: function (status) {
        return status >= 200 && status < 400;
      }
    });

    // Inject base tag to fix relative URLs
    let html = response.data;

    // Add base href if not present
    const baseUrl = new URL(url).origin;
    if (!html.includes('<base')) {
      html = html.replace(
        /<head>/i,
        `<head><base href="${url}" target="_blank">`
      );
    }

    // Inject script to open external links in new tab and notify parent
    const injectedScript = `
      <script>
        // Make all links open in new tab
        document.addEventListener('DOMContentLoaded', function() {
          document.querySelectorAll('a').forEach(function(link) {
            if (link.href && !link.target) {
              link.target = '_blank';
            }
            link.addEventListener('click', function(e) {
              // Notify parent window of click
              if (window.parent) {
                window.parent.postMessage({
                  type: 'sandbox-link-click',
                  url: link.href
                }, '*');
              }
            });
          });
        });
      </script>
    `;

    html = html.replace('</body>', `${injectedScript}</body>`);

    return {
      success: true,
      html: html,
      contentType: response.headers['content-type'] || 'text/html'
    };

  } catch (error) {
    console.error('Proxy error:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

module.exports = { proxyUrl };
