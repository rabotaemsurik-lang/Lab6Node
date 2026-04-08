import { GameModel, IGame } from '../models/game.model';

export const storage = {
    async getAll(query: any = {}) {
        const { page = 1, limit = 10, sort = '-createdAt', genre, minPlayers } = query;
        const skip = (Number(page) - 1) * Number(limit);

        // Будуємо об'єкт фільтрації Mongoose
        const filter: any = {};
        if (genre) filter.genre = genre;
        if (minPlayers) filter.minPlayers = { $gte: Number(minPlayers) }; // Більше або дорівнює

        // Виконуємо запит паралельно
        const [data, total] = await Promise.all([
            GameModel.find(filter).sort(sort as string).skip(skip).limit(Number(limit)),
            GameModel.countDocuments(filter)
        ]);

        return {
            data,
            pagination: {
                page: Number(page),
                limit: Number(limit),
                total,
                pages: Math.ceil(total / Number(limit)) || 1
            }
        };
    },

    async getById(id: string): Promise<IGame | null> {
        return GameModel.findById(id);
    },

    async create(data: any): Promise<IGame> {
        return GameModel.create(data);
    },

    async update(id: string, data: any): Promise<IGame | null> {
        // runValidators перевіряє дані при оновленні, new повертає оновлений док
        return GameModel.findByIdAndUpdate(id, data, { new: true, runValidators: true });
    },

    async delete(id: string): Promise<IGame | null> {
        return GameModel.findByIdAndDelete(id);
    }
};