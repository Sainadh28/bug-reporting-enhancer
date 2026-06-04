import express from 'express';
import cors from 'cors';
import { settingsRouter } from './routes/settings.js';
import { testConnectionRouter } from './routes/test-connection.js';
import { ticketRouter } from './routes/ticket.js';

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json({ limit: '20mb' }));

// Routes
app.use('/api', settingsRouter);
app.use('/api', testConnectionRouter);
app.use('/api', ticketRouter);

app.listen(PORT, () => {
    console.log(`🚀 Bug Report server running on http://localhost:${PORT}`);
});
