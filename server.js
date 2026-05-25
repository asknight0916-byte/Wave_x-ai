const express = require('express');
const cors = require('cors');
const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb' }));
app.use(express.static('public'));

// ─── SECURITY ───
const validateApiKey = (req, res, next) => {
  const apiKey = req.body.apiKey;
  if (!apiKey) {
    return res.status(400).json({ error: 'API key required' });
  }
  next();
};

// ─── CLAUDE CHAT ENDPOINT ───
app.post('/api/chat', validateApiKey, async (req, res) => {
  try {
    const { messages, system, apiKey } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: 'Invalid messages format' });
    }

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 2048,
        system: system || 'You are a helpful AI assistant.',
        messages: messages
      })
    });

    if (!response.ok) {
      const error = await response.json();
      return res.status(response.status).json({ error: error.error?.message || 'Claude API error' });
    }

    const data = await response.json();
    res.json({
      content: data.content,
      message: data.content?.[0]?.text || 'No response'
    });

  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ─── IMAGE GENERATION PROXY ───
app.post('/api/generate-image', validateApiKey, async (req, res) => {
  try {
    const { prompt, stabilityKey } = req.body;

    if (!prompt || !stabilityKey) {
      return res.status(400).json({ error: 'Prompt and Stability key required' });
    }

    const response = await fetch('https://api.stability.ai/v1/generation/stable-diffusion-xl-1024-v1-0/text-to-image', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': `Bearer ${stabilityKey}`
      },
      body: JSON.stringify({
        text_prompts: [
          { text: prompt, weight: 1 },
          { text: 'blurry, bad quality, distorted', weight: -1 }
        ],
        cfg_scale: 7,
        width: 1024,
        height: 1024,
        steps: 30,
        samples: 1
      })
    });

    if (!response.ok) {
      const error = await response.json();
      return res.status(response.status).json({ error: error.message || 'Stability API error' });
    }

    const data = await response.json();
    res.json(data);

  } catch (error) {
    console.error('Image generation error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ─── HEALTH CHECK ───
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'WaveX AI Server is running' });
});

// ─── 404 HANDLER ───
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ─── ERROR HANDLER ───
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
app.listen(PORT, () => {
  console.log(`🌊 WaveX AI Server running on port ${PORT}`);
  console.log(`📍 Local: http://localhost:${PORT}`);
  console.log(`🚀 Ready to process requests!`);
});
