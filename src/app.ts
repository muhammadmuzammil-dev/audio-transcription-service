import 'express-async-errors';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { audioRoutes } from './routes/audio.routes';
import { transcriptionRoutes } from './routes/transcription.routes';
import { healthRoutes } from './routes/health.routes';
import { errorHandlerMiddleware } from './middleware/error-handler.middleware';
import { apiRateLimiter } from './middleware/rate-limiter.middleware';

const app = express();

app.use(helmet());
app.use(cors());
app.use(morgan('combined'));
app.use(express.json());
app.use('/api', apiRateLimiter);

app.use('/health', healthRoutes);
app.use('/api/v1/audio', audioRoutes);
app.use('/api/v1/transcriptions', transcriptionRoutes);

app.use((_req, res) => res.status(404).json({ success: false, message: 'Route not found' }));
app.use(errorHandlerMiddleware);

export { app };
