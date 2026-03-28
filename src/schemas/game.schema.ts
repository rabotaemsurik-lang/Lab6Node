import { z } from 'zod';

export const createGameSchema = z.object({
    title: z.string().min(1).max(100),
    description: z.string().max(500).optional(),
    minPlayers: z.number().int().min(1).max(20),
    genre: z.enum(['Strategy', 'RPG', 'Party', 'Family', 'Card']),
    rating: z.number().min(0).max(10).optional()
});

export const updateGameSchema = createGameSchema.partial();

export type CreateGameInput = z.infer<typeof createGameSchema>;
export type UpdateGameInput = z.infer<typeof updateGameSchema>;

export type Game = CreateGameInput & {
    id: string;
    createdAt: Date;
    updatedAt: Date;
};