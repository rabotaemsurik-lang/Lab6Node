import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import mongoose from 'mongoose';
export const errorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
    if (err instanceof ZodError) {
        return res.status(400).json({ error: 'Помилка валідації даних', details: err.issues });
    }
    if (err instanceof mongoose.Error.CastError && err.kind === 'ObjectId') {
        return res.status(400).json({ error: 'Невалідний формат ID' });
    }
    if (err instanceof mongoose.Error.ValidationError) {
        return res.status(400).json({ error: 'Помилка схеми БД', details: err.message });
    }
    if (err.code === 11000) {
        return res.status(409).json({ error: 'Конфлікт. Такий запис вже існує' });
    }
    console.error('Unhandled Error:', err);
    res.status(500).json({ error: 'Внутрішня помилка сервера' });
};