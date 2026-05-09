import mongoose, { Schema, Document } from 'mongoose';

export interface IGame extends Document {
    title: string;
    description?: string;
    minPlayers: number;
    genre: string;
    rating: number;
    ownerId: mongoose.Types.ObjectId;
    createdAt: Date;
    updatedAt: Date;
    isHighlyRated: boolean;
}

const gameSchema = new Schema({
    title: {
        type: String,
        required: true,
        trim: true,
        validate: {
            validator: (value: string) => !value.toLowerCase().includes('test'),
            message: 'Назва гри не може містити слово "test"'
        }
    },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    description: { type: String, maxlength: 500 },
    minPlayers: { type: Number, required: true, min: 1, max: 20 },
    genre: {
        type: String,
        required: true,
        enum: ['Strategy', 'RPG', 'Party', 'Family', 'Card']
    },
    rating: { type: Number, default: 0, min: 0, max: 10 }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

gameSchema.virtual('isHighlyRated').get(function() {
    return this.rating >= 8;
});

export const GameModel = mongoose.model<IGame>('Game', gameSchema);