require('dotenv').config();
const express = require('express');
const cors    = require('cors');

const recordsRouter = require('./routes/records');
const webhookRouter = require('./routes/webhook');

const app  = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.use('/api/records', recordsRouter);
app.use('/webhook',     webhookRouter);

app.get('/health', (_, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  console.log(`SN Knowledge backend running on http://localhost:${PORT}`);
});
