import mongoose, { Schema, Document, Model } from 'mongoose';
import mongoose_connection from '../_core_app_connectivities/db_mongo_mongoose';

// Use the existing MongoDB connection
const db = mongoose_connection.useDb(process.env.MONGO_DB_NAME || 'social_media_analytics');

interface IUser extends Document {
  _id: mongoose.Types.ObjectId;
  email: string;
  password: string;
  name: string;
  role: 'admin' | 'user';
  refresh_token?: string;
  created_at: Date;
  updated_at: Date;
}

const user_schema = new Schema<IUser>({
  _id: {
    type: Schema.Types.ObjectId,
    default: () => new mongoose.Types.ObjectId(),
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  password: {
    type: String,
    required: true,
    minlength: 6,
  },
  name: {
    type: String,
    required: true,
    trim: true,
  },
  role: {
    type: String,
    enum: ['admin', 'user'],
    default: 'user',
    required: true,
  },
  refresh_token: {
    type: String,
    default: null,
  },
  created_at: {
    type: Date,
    default: Date.now,
  },
  updated_at: {
    type: Date,
    default: Date.now,
  },
}, {
  versionKey: false,
});

// Indexes
// Note: email index is automatically created by unique: true in schema definition
user_schema.index({ role: 1 });
user_schema.index({ refresh_token: 1 }); // Index for refresh token lookups

// Update updated_at before saving
user_schema.pre('save', function (this: IUser, next) {
  (this as any).updated_at = new Date();
  next();
});

const user_model: Model<IUser> = db.model<IUser>('user', user_schema);

export { IUser, user_model };

