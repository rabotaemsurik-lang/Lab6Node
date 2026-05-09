import { Router, Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { UserModel } from '../models/user.model';
import { validate } from '../middleware/validate';
import { authSchema } from '../schemas/auth.schema';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'super-secret';
const REFRESH_SECRET = process.env.REFRESH_SECRET || 'refresh-secret';

const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict' as const,
};

router.post('/register', validate(authSchema), async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { email, password } = req.body;
        const existing = await UserModel.findOne({ email });
        if (existing) return res.status(409).json({ error: 'Користувач вже існує' });

        await UserModel.create({ email, passwordHash: password });
        res.status(201).json({ message: 'Зареєстровано успішно' });
    } catch (e) { next(e); }
});

router.post('/login', validate(authSchema), async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { email, password } = req.body;
        const user = await UserModel.findOne({ email });
        if (!user || !(await user.comparePassword(password))) {
            return res.status(401).json({ error: 'Невірні облікові дані' });
        }

        const accessToken = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '15m' });
        const refreshToken = jwt.sign({ userId: user._id }, REFRESH_SECRET, { expiresIn: '30d' });

        res.cookie('access_token', accessToken, cookieOptions);
        res.cookie('refresh_token', refreshToken, cookieOptions);
        res.json({ message: 'Вхід виконано' });
    } catch (e) { next(e); }
});

router.post('/refresh', async (req: Request, res: Response) => {
    const token = req.cookies.refresh_token;
    if (!token) return res.status(401).json({ error: 'No refresh token' });

    try {
        const decoded = jwt.verify(token, REFRESH_SECRET) as { userId: string };

        const newAccess = jwt.sign({ userId: decoded.userId }, JWT_SECRET, { expiresIn: '15m' });
        const newRefresh = jwt.sign({ userId: decoded.userId }, REFRESH_SECRET, { expiresIn: '30d' });

        res.cookie('access_token', newAccess, cookieOptions);
        res.cookie('refresh_token', newRefresh, cookieOptions);
        res.json({ message: 'Токени оновлено' });
    } catch (err) {
        res.status(403).json({ error: 'Invalid refresh token' });
    }
});

router.post('/logout', (req, res) => {
    res.clearCookie('access_token');
    res.clearCookie('refresh_token');
    res.json({ message: 'Вихід виконано' });
});

export default router;