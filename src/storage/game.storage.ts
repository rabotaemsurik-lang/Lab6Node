import { Game, CreateGameInput, UpdateGameInput } from '../schemas/game.schema';
import { randomUUID } from 'crypto';

class GameStorage {
    private games = new Map<string, Game>();

    getAll(filters?: { genre?: string; minPlayers?: number }) {
        let result = Array.from(this.games.values());

        if (filters?.genre) {
            result = result.filter(g => g.genre === filters.genre);
        }
        if (filters?.minPlayers) {
            result = result.filter(g => g.minPlayers >= filters.minPlayers!);
        }
        return result;
    }

    getById(id: string) { return this.games.get(id); }

    create(data: CreateGameInput): Game {
        const id = randomUUID();
        const now = new Date();
        const newGame: Game = { ...data, id, createdAt: now, updatedAt: now };
        this.games.set(id, newGame);
        return newGame;
    }

    update(id: string, data: UpdateGameInput): Game | null {
        const existing = this.games.get(id);
        if (!existing) return null;
        const updated: Game = { ...existing, ...data, updatedAt: new Date() };
        this.games.set(id, updated);
        return updated;
    }

    delete(id: string): boolean { return this.games.delete(id); }

    clear() { this.games.clear(); }
}

export const storage = new GameStorage();