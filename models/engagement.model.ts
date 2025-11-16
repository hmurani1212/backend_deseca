import mongoose,{Schema,Document,Model} from 'mongoose';
import mongoose_connection from '../_core_app_connectivities/db_mongo_mongoose';

const db=mongoose_connection.useDb(process.env.MONGO_DB_NAME||'social_media_analytics');

interface IEngagementMetrics {
  likes: number;
  comments: number;
  shares: number;
  clicks: number;
  impressions: number;
}

interface IEngagement extends Document {
  _id: mongoose.Types.ObjectId;
  post_id: mongoose.Types.ObjectId;
  user_id: mongoose.Types.ObjectId;
  timestamp: Date;
  platform: string;
  metrics: IEngagementMetrics;
  hour_of_day: number; // 0-23, denormalized for query performance
  day_of_week: number; // 0-6, denormalized for query performance
  created_at: Date;
}

const engagement_schema=new Schema<IEngagement>({
  _id: {
    type: Schema.Types.ObjectId,
    default: () => new mongoose.Types.ObjectId(),
  },
  post_id: {
    type: Schema.Types.ObjectId,
    required: true,
    ref: 'post',
    index: true,
  },
  user_id: {
    type: Schema.Types.ObjectId,
    required: true,
    ref: 'user',
    index: true,
  },
  timestamp: {
    type: Date,
    required: true,
    default: Date.now,
  },
  platform: {
    type: String,
    required: true,
  },
  metrics: {
    likes: {
      type: Number,
      default: 0,
      min: 0,
    },
    comments: {
      type: Number,
      default: 0,
      min: 0,
    },
    shares: {
      type: Number,
      default: 0,
      min: 0,
    },
    clicks: {
      type: Number,
      default: 0,
      min: 0,
    },
    impressions: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  hour_of_day: {
    type: Number,
    required: true,
    min: 0,
    max: 23,
    index: true,
  },
  day_of_week: {
    type: Number,
    required: true,
    min: 0,
    max: 6,
    index: true,
  },
  created_at: {
    type: Date,
    default: Date.now,
  },
},{
  versionKey: false,
});

// Compound indexes for optimal time analysis and performance
engagement_schema.index({post_id: 1,timestamp: -1});
engagement_schema.index({user_id: 1,timestamp: -1});
engagement_schema.index({user_id: 1,day_of_week: 1,hour_of_day: 1});
engagement_schema.index({timestamp: 1},{expireAfterSeconds: 7776000}); // 90 days TTL
// Additional index for dashboard aggregation queries
engagement_schema.index({user_id: 1,timestamp: 1}); // For date range queries
// Index for platform performance queries
engagement_schema.index({user_id: 1,platform: 1}); // For platform performance aggregation
engagement_schema.index({platform: 1}); // For admin platform queries

// Pre-save hook to set denormalized fields
engagement_schema.pre('save',function(this: IEngagement,next) {
  if(this.isNew||this.isModified('timestamp')) {
    const date=new Date((this as any).timestamp);
    // Use UTC methods to ensure consistency regardless of server timezone
    (this as any).hour_of_day=date.getUTCHours();
    // Convert day_of_week: Monday=0, Tuesday=1, ..., Sunday=6
    // JavaScript getUTCDay() returns: Sunday=0, Monday=1, ..., Saturday=6
    const utcDay=date.getUTCDay();
    (this as any).day_of_week=utcDay===0?6:utcDay-1; // Convert Sunday (0) to 6, others shift by -1
  }
  next();
});

const engagement_model: Model<IEngagement>=db.model<IEngagement>('engagement',engagement_schema);

export {IEngagement,IEngagementMetrics,engagement_model};

