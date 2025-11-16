import mongoose, { Schema, Document, Model } from 'mongoose';
import mongoose_connection from '../_core_app_connectivities/db_mongo_mongoose';

const db = mongoose_connection.useDb(process.env.MONGO_DB_NAME || 'social_media_analytics');

interface IAnalyticsCache extends Document {
  _id: mongoose.Types.ObjectId;
  cache_key: string;
  user_id: mongoose.Types.ObjectId;
  data: any;
  expires_at: Date;
  created_at: Date;
}

const analytics_cache_schema = new Schema<IAnalyticsCache>({
  _id: {
    type: Schema.Types.ObjectId,
    default: () => new mongoose.Types.ObjectId(),
  },
  cache_key: {
    type: String,
    required: true,
    unique: true,
  },
  user_id: {
    type: Schema.Types.ObjectId,
    required: true,
    ref: 'user',
  },
  data: {
    type: Schema.Types.Mixed,
    required: true,
  },
  expires_at: {
    type: Date,
    required: true,
  },
  created_at: {
    type: Date,
    default: Date.now,
  },
}, {
  versionKey: false,
});

// Indexes
// Note: cache_key index is automatically created by unique: true in schema definition
analytics_cache_schema.index({ user_id: 1 });
analytics_cache_schema.index({ expires_at: 1 }, { expireAfterSeconds: 0 });

const analytics_cache_model: Model<IAnalyticsCache> = db.model<IAnalyticsCache>('analytics_cache', analytics_cache_schema);

export { IAnalyticsCache, analytics_cache_model };

