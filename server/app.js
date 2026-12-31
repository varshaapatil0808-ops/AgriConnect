// AgriConnect - Main Express Application Server (Port 3000)
// Developer: Varsha Patil

const express = require('express');
const os = require('os');
const path = require('path');
const helmet = require('helmet');
const compression = require('compression');
const cors = require('cors');
const cookieParser = require('cookie-parser');

const apiRouter = require('./routes/api');
const { verifyToken } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 3000;

// Security & performance middleware
app.use(helmet({
  contentSecurityPolicy: false, // Allow local scripts, inline SVGs and canvas
  crossOriginEmbedderPolicy: false
}));
app.use(compression());
app.use(cors({ origin: true, credentials: true }));
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Global JWT token extraction middleware
app.use(verifyToken);

// Static assets
app.use(express.static(path.join(__dirname, '../public')));
if (process.env.VERCEL) {
  app.use('/uploads', express.static(path.join(os.tmpdir(), 'uploads')));
}

// Health endpoints
app.get('/health', (req, res) => {
  res.json({ success: true, service: 'node-express-gateway', status: 'healthy', port: PORT });
});
app.get('/api/health', (req, res) => {
  res.json({ success: true, service: 'node-express-gateway', status: 'healthy', port: PORT });
});

// Mount API router
app.use('/api', apiRouter);

// HTML Page Routes
const sendHtml = (file) => (req, res) => {
  res.sendFile(path.join(__dirname, `../public/pages/${file}`));
};

// 1. Home Page
app.get('/', sendHtml('index.html'));

// 2. Public Sub-Pages
app.get('/equipment', sendHtml('equipment.html'));
app.get('/search', sendHtml('search.html'));
app.get('/book', sendHtml('book.html'));
app.get('/track', sendHtml('track.html'));
app.get('/pricing', sendHtml('pricing.html'));
app.get('/owners', sendHtml('owners.html'));
app.get('/advisory', sendHtml('advisory.html'));
app.get('/support', sendHtml('support.html'));
app.get('/products', sendHtml('products.html'));

// 3. Standalone Portal Routes (Separate Layout)
app.get('/portal', sendHtml('portal/portal_index.html'));
app.get('/portal/farmer', sendHtml('portal/farmer.html'));
app.get('/portal/owner', sendHtml('portal/owner.html'));
app.get('/portal/operator', sendHtml('portal/operator.html'));
app.get('/portal/dealer', sendHtml('portal/dealer.html'));
app.get('/portal/officer', sendHtml('portal/officer.html'));
app.get('/portal/admin', sendHtml('portal/admin.html'));

// 404 Handler
app.use((req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ success: false, error: 'API endpoint not found' });
  }
  res.status(404).sendFile(path.join(__dirname, '../public/pages/404.html'));
});

// Central Error Handler
app.use((err, req, res, next) => {
  console.error('[UNCAUGHT APP ERROR]', err);
  if (req.path.startsWith('/api/')) {
    return res.status(500).json({ success: false, error: err.message || 'Internal Server Error' });
  }
  res.status(500).send(`
    <html>
      <body style="font-family:sans-serif;padding:40px;text-align:center;">
        <h1 style="color:#b91c1c;">500 &ndash; Server Error</h1>
        <p>${err.message}</p>
        <a href="/" style="color:#166534;font-weight:bold;">Return to AgriConnect Home</a>
      </body>
    </html>
  `);
});

// Start Server if run directly
if (require.main === module) {
  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`================================================================`);
    console.log(` AgriConnect Web & API Server running at http://localhost:${PORT}`);
    console.log(` Developer: Varsha Patil`);
    console.log(`================================================================`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`Port ${PORT} is in use. Trying port ${Number(PORT) + 1}...`);
      app.listen(Number(PORT) + 1);
    } else {
      console.error('Server error:', err);
    }
  });
}

module.exports = app;
