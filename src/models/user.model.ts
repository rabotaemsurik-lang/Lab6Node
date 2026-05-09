import mongoose, { Schema, Document } from 'mongoose';
import bcrypt from 'bcryptjs';export interface IUser extends Document {
    email: string;
    passwordHash: string;
    comparePassword: (password: string) => Promise<boolean>;
}

const userSchema = new Schema({
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true }
}, { timestamps: true });

userSchema.pre('save', async function() {
    if (!this.isModified('passwordHash')) return;
    try {
        const salt = await bcrypt.genSalt(10);
        this.passwordHash = await bcrypt.hash(this.passwordHash, salt);
    } catch (error) {
        throw error;
    }
});
userSchema.methods.comparePassword = async function(password: string) {
    return bcrypt.compare(password, this.passwordHash);
};

export const UserModel = mongoose.model<IUser>('User', userSchema);