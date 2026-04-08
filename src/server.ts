import 'dotenv/config';
import app from './app';
import mongoose from 'mongoose';
import { connectDB } from './config/database';

const PORT = process.env.PORT || 3000;

async function startServer() {
    await connectDB();

    const server = app.listen(PORT, () => {
        console.log(`🚀 Сервер запущено на http://localhost:${PORT}`);
    });

    // Graceful shutdown
    process.on('SIGTERM', async () => {
        console.log('🛑 Отримано сигнал SIGTERM. Закриваємо з\'єднання...');
        await mongoose.connection.close();
        server.close(() => {
            console.log('Процес завершено.');
            process.exit(0);
        });
    });
}

startServer();