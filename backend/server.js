require('dotenv').config();
const express = require('express');
const cors    = require('cors');

const recordsRouter   = require('./routes/records');
const webhookRouter   = require('./routes/webhook');
const instancesRouter = require('./routes/instances');
const projectsRouter  = require('./routes/projects');
const linksRouter     = require('./routes/links');
const templatesRouter = require('./routes/templates');

const app  = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.use('/api/records',   recordsRouter);
app.use('/api/instances', instancesRouter);
app.use('/api/projects',  projectsRouter);
app.use('/api/links',     linksRouter);
app.use('/api/templates', templatesRouter);
app.use('/webhook',       webhookRouter);

app.get('/health', (_, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  console.log(`SN Knowledge backend running on http://localhost:${PORT}`);
});
