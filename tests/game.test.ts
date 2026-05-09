import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app';
import { GameModel } from '../src/models/game.model';
import { UserModel } from '../src/models/user.model';
import { connectTestDB, closeTestDB, clearTestDB } from './setup';

beforeAll(async () => await connectTestDB());
afterAll(async () => await closeTestDB());
beforeEach(async () => await clearTestDB());

describe('Full API & Mongoose Integration Tests', () => {
    let agent: any;
    let userId: string;
    let refreshTokenCookie: string;

    beforeEach(async () => {
        agent = request.agent(app);
        const email = 'test@test.com';
        const password = 'password123';

        // Реєстрація
        await agent.post('/auth/register').send({ email, password });

        // Логін (зберігаємо agent для access_token і вручну дістаємо refresh_token)
        const loginRes = await agent.post('/auth/login').send({ email, password });
        expect(loginRes.status).toBe(200);

        // ВИПРАВЛЕНО: Додано fallback [] на випадок undefined
        const cookies: string[] = loginRes.get('Set-Cookie') || [];
        refreshTokenCookie = cookies.find((c: string) => c.startsWith('refresh_token=')) || '';

        const user = await UserModel.findOne({ email });
        // ВИПРАВЛЕНО: Безпечне отримання ID
        userId = user ? user._id.toString() : '';
    });

    const getValidGame = () => ({
        title: 'Catan',
        minPlayers: 3,
        genre: 'Strategy',
        rating: 9,
        ownerId: userId
    });

    describe('System Health & Global Handlers', () => {
        it('GET /health - should return 200 OK', async () => {
            const res = await request(app).get('/health');
            expect(res.status).toBe(200);
            expect(res.body.status).toBe('OK');
        });

        it('should return 404 for unknown route', async () => {
            const res = await request(app).get('/api/some-random-unknown-route');
            expect(res.status).toBe(404);
        });

        it('should return 400 CastError for invalid MongoDB ID format', async () => {
            const res = await request(app).get('/api/games/invalid-id-format');
            expect(res.status).toBe(400);
            expect(res.body.error).toBe('Невалідний формат ID');
        });
    });

    describe('Auth API', () => {
        it('POST /auth/register - should return 409 if user already exists', async () => {
            const res = await request(app).post('/auth/register').send({
                email: 'test@test.com',
                password: 'password123'
            });
            expect(res.status).toBe(409);
        });

        it('POST /auth/login - should return 401 for non-existent user', async () => {
            const res = await request(app).post('/auth/login').send({
                email: 'wrong@test.com',
                password: 'password123'
            });
            expect(res.status).toBe(401);
        });

        it('POST /auth/login - should return 401 for invalid password', async () => {
            const res = await request(app).post('/auth/login').send({
                email: 'test@test.com',
                password: 'wrongpassword'
            });
            expect(res.status).toBe(401);
        });

        it('POST /auth/refresh - should refresh tokens successfully', async () => {
            const res = await request(app)
                .post('/auth/refresh')
                .set('Cookie', refreshTokenCookie ? [refreshTokenCookie] : []);
            expect(res.status).toBe(200);
        });

        it('POST /auth/refresh - should return 401 if no token provided', async () => {
            const res = await request(app).post('/auth/refresh');
            expect(res.status).toBe(401);
        });

        it('POST /auth/logout - should clear cookies', async () => {
            const res = await request(app).post('/auth/logout');
            expect(res.status).toBe(200);
            const cookies: string[] = res.get('Set-Cookie') || [];
            expect(cookies.some((c: string) => c.includes('access_token=;'))).toBeTruthy();
        });
    });

    describe('Auth Middleware', () => {
        it('should return 401 if not authenticated (No Cookie)', async () => {
            const res = await request(app).post('/api/games').send(getValidGame());
            expect(res.status).toBe(401);
        });
    });

    describe('Games API CRUD & Ownership', () => {
        it('POST /api/games - should create a game with ownerId', async () => {
            const res = await agent.post('/api/games').send({
                title: 'Authorized Game',
                minPlayers: 2,
                genre: 'Party'
            });
            expect(res.status).toBe(201);
            expect(res.body.ownerId).toBe(userId);
        });

        it('POST /api/games - should return 400 on validation error', async () => {
            const res = await agent.post('/api/games').send({ title: '' });
            expect(res.status).toBe(400);
        });

        it('PATCH /api/games/:id - should return 403 if not owner', async () => {
            const anotherUser = await UserModel.create({ email: 'other@test.com', passwordHash: 'hash' });
            const game = await GameModel.create({
                ...getValidGame(),
                title: 'Not Mine',
                ownerId: anotherUser._id
            });
            const res = await agent.patch(`/api/games/${game._id}`).send({ title: 'Hacked' });
            expect(res.status).toBe(403);
        });

        it('DELETE /api/games/:id - should return 403 if not owner', async () => {
            const anotherUser = await UserModel.create({ email: 'other2@test.com', passwordHash: 'hash' });
            const game = await GameModel.create({
                ...getValidGame(),
                ownerId: anotherUser._id
            });
            const res = await agent.delete(`/api/games/${game._id}`);
            expect(res.status).toBe(403);
        });

        it('GET /api/games/:id - should return game by ID', async () => {
            const game = await GameModel.create(getValidGame());
            const res = await request(app).get(`/api/games/${game._id}`);
            expect(res.status).toBe(200);
            expect(res.body.title).toBe('Catan');
        });

        it('GET /api/games/:id - should return 404 for non-existent game', async () => {
            const fakeId = new mongoose.Types.ObjectId();
            const res = await request(app).get(`/api/games/${fakeId}`);
            expect(res.status).toBe(404);
        });

        it('PATCH /api/games/:id - should update game', async () => {
            const created = await GameModel.create(getValidGame());
            const res = await agent.patch(`/api/games/${created._id}`).send({ rating: 10 });
            expect(res.status).toBe(200);
            expect(res.body.rating).toBe(10);
        });

        it('DELETE /api/games/:id - should delete game', async () => {
            const created = await GameModel.create(getValidGame());
            const res = await agent.delete(`/api/games/${created._id}`);
            expect(res.status).toBe(204);
        });
    });

    describe('Game Storage & Complex Queries', () => {
        beforeEach(async () => {
            await GameModel.create({ ...getValidGame(), title: 'Game 1', genre: 'Strategy', minPlayers: 2 });
            await GameModel.create({ ...getValidGame(), title: 'Game 2', genre: 'Party', minPlayers: 5 });
            await GameModel.create({ ...getValidGame(), title: 'Game 3', genre: 'Strategy', rating: 10 });
        });

        it('GET /api/games - should filter by genre and ownerId', async () => {
            const res = await request(app).get(`/api/games?genre=Strategy&ownerId=${userId}`);
            expect(res.status).toBe(200);
            expect(res.body.data.length).toBe(2);
            expect(res.body.data[0].genre).toBe('Strategy');
        });

        it('GET /api/games/top-rated - should return only highly rated games', async () => {
            const res = await request(app).get('/api/games/top-rated');
            expect(res.status).toBe(200);
            expect(res.body.data.every((g: any) => g.rating >= 8)).toBeTruthy();
        });
    });

    describe('Unit Tests: Mongoose Model', () => {
        it('should have default rating and calculated virtual properties', async () => {
            const gameData = getValidGame();
            const { rating, ...dataWithoutRating } = gameData;
            const game = new GameModel(dataWithoutRating);
            await game.save();
            expect(game.rating).toBe(0);
        });

        it('should trigger custom validation error for "test" in title', async () => {
            const game = new GameModel({ ...getValidGame(), title: 'This is a test game' });
            await expect(game.save()).rejects.toThrow('Назва гри не може містити слово "test"');
        });
    });
});