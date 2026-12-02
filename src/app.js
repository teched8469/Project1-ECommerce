import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { config } from './config/index.js';
import routes from './routes/index.js';
import { apiLimiter } from './middleware/rateLimiters.js';
import { csrfProtection } from './middleware/csrf.js';
import { errorHandler, notFound } from './middleware/error.js';

const app = express();
app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } })); // secure HTTP headers
app.use(cors({ origin: config.clientUrl, credentials: true })); // only our frontend may call the API
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
app.use('/uploads', express.static(config.uploadDir, { maxAge: '7d', index: false }));
app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api', apiLimiter, csrfProtection, routes);
app.use(notFound);
app.use(errorHandler);

export default app;
