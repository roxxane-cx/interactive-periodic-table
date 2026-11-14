const express = require('express');
const path = require('path');
const apiRoutes = require('./src/routes/api');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware for CORS headers
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// Body parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static frontend assets from public/
const publicDir = path.join(__dirname, 'public');
app.use(express.static(publicDir));

// Mount /api routes
app.use('/api', apiRoutes);

// 404 handler for unknown API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({
    error: 'API endpoint not found',
    path: req.originalUrl
  });
});

// Fallback route for SPA or basic status when requesting HTML
app.get('*', (req, res) => {
  res.sendFile(path.join(publicDir, 'index.html'), (err) => {
    if (err) {
      res.status(200).send(`
        <!DOCTYPE html>
        <html>
        <head><title>Periodic Table API</title></head>
        <body style="font-family: sans-serif; padding: 2rem;">
          <h1>Periodic Table & Reaction Engine API</h1>
          <p>Server is running. Available API endpoints:</p>
          <ul>
            <li><a href="/api/health">/api/health</a></li>
            <li><a href="/api/elements">/api/elements</a></li>
            <li><a href="/api/compounds">/api/compounds</a></li>
            <li><a href="/api/quiz">/api/quiz</a></li>
          </ul>
        </body>
        </html>
      `);
    }
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error'
  });
});

let server = null;
if (require.main === module) {
  server = app.listen(PORT, () => {
    console.log(`Periodic Table API server listening on http://localhost:${PORT}`);
  });
}

module.exports = { app, server };
