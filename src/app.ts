import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { ZodError } from 'zod';
import gameRoutes from './routes/game.routes';

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/games', gameRoutes);

// Error Handler
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
    if (err instanceof ZodError) {
        return res.status(400).json({ errors: err.issues });
    }
    res.status(500).json({ error: 'Internal Server Error' });
});

export default app;