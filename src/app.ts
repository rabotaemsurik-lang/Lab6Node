import express, { Request, Response } from 'express';
import cors from 'cors';
import mongoose from 'mongoose'; // Додаємо імпорт mongoose
import gameRoutes from './routes/game.routes';
import { errorHandler } from './middleware/errorHandler';

const app = express();
app.use(cors());
app.use(express.json());

// Завдання 4: Healthcheck-ендпоінт
app.get('/health', (req: Request, res: Response) => {
    // 1 означає 'connected' (підключено)
    const isConnected = mongoose.connection.readyState === 1;

    if (isConnected) {
        res.status(200).json({ status: 'OK', database: 'connected' });
    } else {
        res.status(503).json({ status: 'Service Unavailable', database: 'disconnected' });
    }
});

app.use('/api/games', gameRoutes);

// Централізований обробник помилок
app.use(errorHandler);

export default app;