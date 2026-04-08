import request from 'supertest';
import app from '../src/app';
import { GameModel } from '../src/models/game.model';
import { connectTestDB, closeTestDB, clearTestDB } from './setup';

beforeAll(async () => await connectTestDB());
afterAll(async () => await closeTestDB());
beforeEach(async () => await clearTestDB());

describe('Games API & Mongoose Integration', () => {
    const validGame = {
        title: 'Catan',
        minPlayers: 3,
        genre: 'Strategy',
        rating: 9
    };

    describe('Unit Tests: Mongoose Model', () => {
        it('should have default rating and calculated virtual properties', async () => {
            const game = new GameModel({ title: 'Chess', minPlayers: 2, genre: 'Strategy' });
            await game.save();
            expect(game.rating).toBe(0); // Дефолт
            expect(game.isHighlyRated).toBe(false); // Віртуальне поле
        });

        it('should trigger custom validation error for "test" in title', async () => {
            const game = new GameModel({ ...validGame, title: 'This is a test game' });
            await expect(game.save()).rejects.toThrow('Назва гри не може містити слово "test"');
        });
    });

    describe('API Tests', () => {
        it('POST /api/games - should create a game', async () => {
            const res = await request(app).post('/api/games').send(validGame);
            expect(res.status).toBe(201);
            expect(res.body.title).toBe(validGame.title);
            expect(res.body).toHaveProperty('id');
        });

        it('GET /api/games - should return paginated data', async () => {
            await GameModel.create(validGame);
            const res = await request(app).get('/api/games?page=1&limit=5');
            expect(res.status).toBe(200);
            expect(res.body.data.length).toBe(1);
            expect(res.body.pagination.total).toBe(1);
        });

        it('GET /api/games/:id - should return 400 for invalid ObjectId format', async () => {
            const res = await request(app).get('/api/games/not-a-mongo-id');
            expect(res.status).toBe(400); // Спрацьовує CastError
        });

        it('PATCH /api/games/:id - should update game', async () => {
            const created = await GameModel.create(validGame);
            const res = await request(app).patch(`/api/games/${created._id}`).send({ rating: 10 });
            expect(res.status).toBe(200);
            expect(res.body.rating).toBe(10);
            expect(res.body.isHighlyRated).toBe(true);
        });

        it('DELETE /api/games/:id - should delete game', async () => {
            const created = await GameModel.create(validGame);
            const res = await request(app).delete(`/api/games/${created._id}`);
            expect(res.status).toBe(204);

            const findDeleted = await GameModel.findById(created._id);
            expect(findDeleted).toBeNull();
        });

        it('GET /api/games?minPlayers=5 - should filter correctly', async () => {
            await GameModel.create({ ...validGame, minPlayers: 2 });
            await GameModel.create({ ...validGame, minPlayers: 6 });
            const res = await request(app).get('/api/games?minPlayers=5');
            expect(res.body.data.length).toBe(1);
            expect(res.body.data[0].minPlayers).toBe(6);
        });
    });
});