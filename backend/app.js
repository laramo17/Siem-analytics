const path = require('node:path');
const express = require('express');
const authRoutes = require('./routes/authRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const logsRoutes = require('./routes/logsRoutes');
const errorMiddleware = require('./middleware/errorMiddleware');

const FRONTEND = path.join(__dirname, '../frontend/dist');

const app = express();
app.disable('x-powered-by');
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/logs', logsRoutes);
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

// The built frontend. Every other address is a page handled by React.
app.use(express.static(FRONTEND));
app.get('/{*page}', (req, res) => res.sendFile('index.html', { root: FRONTEND }));

app.use(errorMiddleware);

module.exports = app;
