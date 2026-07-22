import express from 'express';
import cors from 'cors';
import { PORT } from './config/env';

const app = express();

app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`server listening on http://localhost:${PORT}`);
});
