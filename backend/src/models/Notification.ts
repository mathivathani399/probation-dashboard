import mongoose, { Schema, Document, Types } from 'mongoose';

export enum NotificationType {
  KPI_SETUP_INITIATED = 'KPI_SETUP_INITIATED',
  KPI_PLAN_NOT_PUBLISHED = 'KPI_PLAN_NOT_PUBLISHED',
  KPI_PLAN_PUBLISHED = 'KPI_PLAN_PUBLISHED',
  KPI_PLAN_REVISED = 'KPI_PLAN_REVISED',
  REVIEW_APPROACHING = 'REVIEW_APPROACHING',
  REVIEW_OVERDUE = 'REVIEW_OVERDUE',
  PROBATION_END_APPROACHING = 'PROBATION_END_APPROACHING',
  FINAL_DECISION_RECORDED = 'FINAL_DECISION_RECORDED',
  ACTION_ITEM_ASSIGNED = 'ACTION_ITEM_ASSIGNED',
  ACTION_ITEM_DUE = 'ACTION_ITEM_DUE'
}

export interface INotification extends Document {
  recipient: Types.ObjectId;
  type: NotificationType;
  title: string;
  message: string;
  relatedEmployee?: Types.ObjectId;
  relatedReview?: Types.ObjectId;
  relatedKPIPlan?: Types.ObjectId;
  actionUrl?: string;
  read: boolean;
  readAt?: Date;
  emailSent: boolean;
  emailSentAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const NotificationSchema: Schema = new Schema(
  {
    recipient: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: Object.values(NotificationType),
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    relatedEmployee: {
      type: Schema.Types.ObjectId,
      ref: 'Employee',
    },
    relatedReview: {
      type: Schema.Types.ObjectId,
      ref: 'Review',
    },
    relatedKPIPlan: {
      type: Schema.Types.ObjectId,
      ref: 'KPIPlan',
    },
    actionUrl: {
      type: String,
      trim: true,
    },
    read: {
      type: Boolean,
      default: false,
    },
    readAt: {
      type: Date,
    },
    emailSent: {
      type: Boolean,
      default: false,
    },
    emailSentAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
NotificationSchema.index({ recipient: 1, read: 1 });
NotificationSchema.index({ createdAt: -1 });
NotificationSchema.index({ type: 1 });

export default mongoose.model<INotification>('Notification', NotificationSchema);
