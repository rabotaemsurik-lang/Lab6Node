import { Request, Response, NextFunction } from 'express';
import * as jwt from 'jsonwebtoken';

// Розширюємо стандартний тип Request, щоб додати туди userId
declare global {
    namespace Express {
        interface Request {
            userId?: string;
        }
    }
}

export const requireAuth = (req: Request, res: Response, next: NextFunction) => {
    const token = req.cookies.access_token;
    // console.log('Cookies received:', req.cookies); // Тимчасово для дебагу

    if (!token) {
        return res.status(401).json({ error: 'Необхідна автентифікація' });
    }

    try {
        const secret = process.env.JWT_SECRET || 'super-secret'; // Замість 'fallback-secret'
        const decoded = jwt.verify(token, secret) as { userId: string };

        req.userId = decoded.userId;
        next();
    } catch (err) {
        return res.status(401).json({ error: 'Невалідний або прострочений токен' });
    }
};