import mongoose, { Schema, Document, Model } from 'mongoose';
import mongoose_connection from '../_core_app_connectivities/db_mongo_mongoose';

// Use the existing MongoDB connection
const db = mongoose_connection.useDb(process.env.MONGO_DB_NAME || 'social_media_analytics');

interface ISecurityLog extends Document {
  _id: mongoose.Types.ObjectId;
  log_data: any; // Mixed type - can store any data structure
  timestamp: Date;
}

const security_log_schema = new Schema<ISecurityLog>({
  _id: {
    type: Schema.Types.ObjectId,
    default: () => new mongoose.Types.ObjectId(),
  },
  log_data: {
    type: Schema.Types.Mixed,
    required: true,
  },
  timestamp: {
    type: Date,
    default: Date.now,
    required: true,
    index: true, // Index for querying by timestamp
  },
}, {
  timestamps: false, // We're using custom timestamp field
  collection: 'security_logs',
});

// Indexes for better query performance
security_log_schema.index({ timestamp: -1 }); // Descending index for recent logs first
security_log_schema.index({ 'log_data.action': 1, timestamp: -1 }); // Index for filtering by action
security_log_schema.index({ 'log_data.user_id': 1, timestamp: -1 }); // Index for filtering by user

const SecurityLog: Model<ISecurityLog> = db.model<ISecurityLog>('SecurityLog', security_log_schema);

export default SecurityLog;
export { ISecurityLog };

