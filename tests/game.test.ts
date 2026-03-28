import request from 'supertest';
import app from '../src/app';
import { storage } from '../src/storage/game.storage';

beforeEach(() => {
    storage.clear();
});

describe('Games API Integration Tests', () => {
    const validGame = {
        title: 'Catan',
        minPlayers: 3,
        genre: 'Strategy' as const,
        rating: 9
    };

    it('POST /api/games - should create a game', async () => {
        const res = await request(app).post('/api/games').send(validGame);
        expect(res.status).toBe(201);
        expect(res.body).toHaveProperty('id');
        expect(res.body.title).toBe(validGame.title);
    });

    it('POST /api/games - should return 400 for missing title', async () => {
        const res = await request(app).post('/api/games').send({ genre: 'RPG' });
        expect(res.status).toBe(400);
    });

    it('GET /api/games - should return all games', async () => {
        storage.create(validGame);
        const res = await request(app).get('/api/games');
        expect(res.status).toBe(200);
        expect(res.body.length).toBe(1);
    });

    it('GET /api/games/:id - should return game by id', async () => {
        const created = storage.create(validGame);
        const res = await request(app).get(`/api/games/${created.id}`);
        expect(res.status).toBe(200);
        expect(res.body.title).toBe(validGame.title);
    });
    it('GET /api/games/:id - should return 404', async () => {
        const res = await request(app).get('/api/games/non-existent-id');
        expect(res.status).toBe(404);
    });
    it('PATCH /api/games/:id - should update rating', async () => {
        const created = storage.create(validGame);
        const res = await request(app)
            .patch(`/api/games/${created.id}`)
            .send({ rating: 10 });
        expect(res.status).toBe(200);
        expect(res.body.rating).toBe(10);
    });

    it('PATCH /api/games/:id - should return 404', async () => {
        const res = await request(app).patch('/api/games/invalid').send({ title: 'New' });
        expect(res.status).toBe(404);
    });

    it('DELETE /api/games/:id - should delete game', async () => {
        const created = storage.create(validGame);
        const res = await request(app).delete(`/api/games/${created.id}`);
        expect(res.status).toBe(204);
        expect(storage.getById(created.id)).toBeUndefined();
    });

    it('GET /api/games?genre=RPG - should filter games', async () => {
        storage.create({ ...validGame, genre: 'Strategy', title: 'S1' });
        storage.create({ ...validGame, genre: 'RPG', title: 'R1' });
        const res = await request(app).get('/api/games?genre=RPG');
        expect(res.body.length).toBe(1);
        expect(res.body[0].genre).toBe('RPG');
    });

    it('GET /api/games?minPlayers=5 - should filter by players', async () => {
        storage.create({ ...validGame, minPlayers: 2 });
        storage.create({ ...validGame, minPlayers: 6 });
        const res = await request(app).get('/api/games?minPlayers=5');
        expect(res.body.length).toBe(1);
        expect(res.body[0].minPlayers).toBe(6);
    });

    it('GET /api/games/top-rated - should return only high rating games', async () => {
        storage.create({ ...validGame, rating: 9, title: 'Good' });
        storage.create({ ...validGame, rating: 5, title: 'Bad' });
        const res = await request(app).get('/api/games/top-rated');
        expect(res.body.length).toBe(1);
        expect(res.body[0].title).toBe('Good');
    });

    it('POST /api/games - should fail when minPlayers is not a number', async () => {
        const res = await request(app).post('/api/games').send({
            ...validGame,
            minPlayers: "п'ять"
        });
        expect(res.status).toBe(400);
    });
});