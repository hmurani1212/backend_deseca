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
    default: () => new Date(), // Create Date object from current local time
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
    default: () => new Date(), // Create Date object from current local time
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
// Note: This hook only runs for .save(), not for insertMany()
// For insertMany(), hour_of_day and day_of_week should be set manually
engagement_schema.pre('save',function(this: IEngagement,next) {
  // Ensure timestamp is set if not provided
  if(!(this as any).timestamp) {
    (this as any).timestamp=new Date();
  }
  
  // Ensure created_at is set if not provided
  if(this.isNew&&!(this as any).created_at) {
    (this as any).created_at=new Date();
  }
  
  // Calculate hour_of_day and day_of_week from timestamp
  if(this.isNew||this.isModified('timestamp')) {
    // Convert timestamp to Date object if it's a number (milliseconds) or already a Date
    const timestamp=(this as any).timestamp;
    const date=timestamp instanceof Date? timestamp:new Date(timestamp);
    // Use local time methods to match user's timezone
    // This ensures hour_of_day and day_of_week reflect local time, not UTC
    (this as any).hour_of_day=date.getHours();
    // Convert day_of_week: Monday=0, Tuesday=1, ..., Sunday=6
    // JavaScript getDay() returns: Sunday=0, Monday=1, ..., Saturday=6
    const localDay=date.getDay();
    (this as any).day_of_week=localDay===0?6:localDay-1; // Convert Sunday (0) to 6, others shift by -1
  }
  next();
});

const engagement_model: Model<IEngagement>=db.model<IEngagement>('engagement',engagement_schema);

export {IEngagement,IEngagementMetrics,engagement_model};

