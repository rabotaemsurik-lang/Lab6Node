import { Router, Request, Response, NextFunction } from 'express';
import { storage } from '../storage/game.storage';
import { validate } from '../middleware/validate';
import { createGameSchema, updateGameSchema } from '../schemas/game.schema';

const router = Router();

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const result = await storage.getAll(req.query);
        res.json(result);
    } catch (e) { next(e); }
});

router.get('/top-rated', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const result = await storage.getAll({ ...req.query, sort: '-rating' });
        // Додаємо тип any для g, щоб TS не сварився на віртуальне поле
        result.data = result.data.filter((g: any) => g.isHighlyRated);
        res.json(result);
    } catch (e) { next(e); }
});

router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
        // Додаємо "as string"
        const game = await storage.getById(req.params.id as string);
        game ? res.json(game) : res.status(404).json({ error: 'Гру не знайдено' });
    } catch (e) { next(e); }
});

router.post('/', validate(createGameSchema), async (req: Request, res: Response, next: NextFunction) => {
    try {
        const game = await storage.create(req.body);
        res.status(201).json(game);
    } catch (e) { next(e); }
});

router.patch('/:id', validate(updateGameSchema), async (req: Request, res: Response, next: NextFunction) => {
    try {
        const game = await storage.update(req.params.id as string, req.body);
        game ? res.json(game) : res.status(404).json({ error: 'Гру не знайдено' });
    } catch (e) { next(e); }
});

router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const deleted = await storage.delete(req.params.id as string);
        deleted ? res.status(204).send() : res.status(404).json({ error: 'Гру не знайдено' });
    } catch (e) { next(e); }
});

export default router;