import express, { Request, Response } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import gameRoutes from './routes/game.routes';
import authRoutes from './routes/auth.routes';
import { errorHandler } from './middleware/errorHandler';

const app = express();
app.use(cors({
    origin: true,
    credentials: true
}));
app.use(express.json());
app.use(cookieParser());
app.get('/health', (req: Request, res: Response) => {
    const isConnected = mongoose.connection.readyState === 1;
    if (isConnected) {
        res.status(200).json({ status: 'OK', database: 'connected' });
    } else {
        res.status(503).json({ status: 'Service Unavailable', database: 'disconnected' });
    }
});

app.use('/auth', authRoutes);
app.use('/api/games', gameRoutes);


app.use(errorHandler);

export default app;