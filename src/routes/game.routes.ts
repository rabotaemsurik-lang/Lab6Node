import { Router, Request, Response, NextFunction } from 'express';
import { GameModel } from '../models/game.model';
import { storage } from '../storage/game.storage';
import { validate } from '../middleware/validate';
import { requireAuth } from '../middleware/requireAuth'; // Мідлвар з попередньої відповіді
import { createGameSchema, updateGameSchema } from '../schemas/game.schema';

const router = Router();

// Публічні маршрути
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const result = await storage.getAll(req.query);
        res.json(result);
    } catch (e) { next(e); }
});

router.get('/top-rated', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const result = await storage.getAll({ ...req.query, sort: '-rating' });
        result.data = result.data.filter((g: any) => g.isHighlyRated);
        res.json(result);
    } catch (e) { next(e); }
});

router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const game = await storage.getById(req.params.id as string);
        game ? res.json(game) : res.status(404).json({ error: 'Гру не знайдено' });
    } catch (e) { next(e); }
});

// Захищені маршрути (потрібен логін)
router.post('/', requireAuth, validate(createGameSchema), async (req: Request, res: Response, next: NextFunction) => {
    try {
        // Додаємо userId з токена до даних гри
        const game = await storage.create({ ...req.body, ownerId: req.userId });
        res.status(201).json(game);
    } catch (e) { next(e); }
});

router.patch('/:id', requireAuth, validate(updateGameSchema), async (req: Request, res: Response, next: NextFunction) => {
    try {
        const game = await GameModel.findById(req.params.id);
        if (!game) return res.status(404).json({ error: 'Гру не знайдено' });

        // Перевірка власника
        if (game.ownerId.toString() !== req.userId) {
            return res.status(403).json({ error: 'Доступ заборонено: ви не власник' });
        }

        const updated = await storage.update(req.params.id as string, req.body);
        res.json(updated);
    } catch (e) { next(e); }
});

router.delete('/:id', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
    try {
        const game = await GameModel.findById(req.params.id);
        if (!game) return res.status(404).json({ error: 'Гру не знайдено' });

        // Перевірка власника
        if (game.ownerId.toString() !== req.userId) {
            return res.status(403).json({ error: 'Доступ заборонено: ви не власник' });
        }

        await storage.delete(req.params.id as string);
        res.status(204).send();
    } catch (e) { next(e); }
});

export default router;