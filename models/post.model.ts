import mongoose, { Schema, Document, Model } from 'mongoose';
import mongoose_connection from '../_core_app_connectivities/db_mongo_mongoose';

const db = mongoose_connection.useDb(process.env.MONGO_DB_NAME || 'social_media_analytics');

interface IPostMetadata {
  hashtags: string[];
  word_count: number;
}

interface IPost extends Document {
  _id: mongoose.Types.ObjectId;
  user_id: mongoose.Types.ObjectId;
  content: string;
  platform: 'twitter' | 'facebook' | 'instagram' | 'linkedin';
  scheduled_at: Date;
  published_at?: Date;
  status: 'draft' | 'scheduled' | 'published' | 'failed';
  metadata: IPostMetadata;
  created_at: Date;
  updated_at: Date;
}

const post_schema = new Schema<IPost>({
  _id: {
    type: Schema.Types.ObjectId,
    default: () => new mongoose.Types.ObjectId(),
  },
  user_id: {
    type: Schema.Types.ObjectId,
    required: true,
    ref: 'user',
    index: true,
  },
  content: {
    type: String,
    required: true,
    maxlength: 1000,
    trim: true,
  },
  platform: {
    type: String,
    enum: ['twitter', 'facebook', 'instagram', 'linkedin'],
    required: true,
    index: true,
  },
  scheduled_at: {
    type: Date,
    required: true,
    index: true,
  },
  published_at: {
    type: Date,
    default: null,
    index: true,
  },
  status: {
    type: String,
    enum: ['draft', 'scheduled', 'published', 'failed'],
    default: 'draft',
    required: true,
    index: true,
  },
  metadata: {
    hashtags: {
      type: [String],
      default: [],
    },
    word_count: {
      type: Number,
      default: 0,
    },
  },
  created_at: {
    type: Date,
    default: Date.now,
    index: true,
  },
  updated_at: {
    type: Date,
    default: Date.now,
  },
}, {
  versionKey: false,
});

// Compound indexes for performance
post_schema.index({ user_id: 1, status: 1, created_at: -1 });
post_schema.index({ user_id: 1, platform: 1 });
post_schema.index({ status: 1, scheduled_at: 1 });
post_schema.index({ status: 1, published_at: -1 });

// Update updated_at before saving
post_schema.pre('save', function (this: IPost, next) {
  (this as any).updated_at = new Date();
  
  // Calculate word count
  if (this.isModified('content')) {
    (this as any).metadata.word_count = (this as any).content.trim().split(/\s+/).filter((word: string) => word.length > 0).length;
    
    // Extract hashtags
    const hashtag_regex = /#[\w]+/g;
    const hashtags = (this as any).content.match(hashtag_regex) || [];
    (this as any).metadata.hashtags = [...new Set(hashtags.map((tag: string) => tag.toLowerCase()))];
  }
  
  next();
});

const post_model: Model<IPost> = db.model<IPost>('post', post_schema);

export { IPost, IPostMetadata, post_model };

