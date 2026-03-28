import { Router } from 'express';
import { storage } from '../storage/game.storage';
import { validate } from '../middleware/validate';
import { createGameSchema, updateGameSchema } from '../schemas/game.schema';

const router = Router();
router.get('/', (req, res) => {
    const genreQuery = req.query['genre'];
    const playersQuery = req.query['minPlayers'];

    const games = storage.getAll({
        genre: typeof genreQuery === 'string' ? genreQuery : undefined,
        minPlayers: playersQuery ? Number(playersQuery) : undefined
    });
    res.json(games);
});

router.get('/top-rated', (_req, res) => {
    const topGames = storage.getAll().filter(g => (g.rating || 0) >= 8);
    res.json(topGames);
});

router.get('/:id', (req, res) => {
    const game = storage.getById(req.params.id);
    game ? res.json(game) : res.status(404).json({ error: 'Not Found' });
});

router.post('/', validate(createGameSchema), (req, res) => {
    const game = storage.create(req.body);
    res.status(201).json(game);
});

router.patch('/:id', validate(updateGameSchema), (req, res) => {
    const game = storage.update(req.params.id as string, req.body);
    if (game) {
        res.json(game);
    } else {
        res.status(404).json({ error: 'Not Found' });
    }
});

router.delete('/:id', (req, res) => {
    const deleted = storage.delete(req.params.id);
    deleted ? res.status(204).send() : res.status(404).json({ error: 'Not Found' });
});

export default router;