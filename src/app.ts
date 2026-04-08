import express from 'express';
import cors from 'cors';
import gameRoutes from './routes/game.routes';
import { errorHandler } from './middleware/errorHandler';

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/games', gameRoutes);

// Централізований обробник помилок
app.use(errorHandler);

export default app;