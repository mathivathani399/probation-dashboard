import mongoose, { Schema, Document, Types } from 'mongoose';

export enum AchievementStatus {
  NOT_STARTED = 'NOT_STARTED',
  IN_PROGRESS = 'IN_PROGRESS',
  ACHIEVED = 'ACHIEVED',
  PARTIALLY_ACHIEVED = 'PARTIALLY_ACHIEVED',
  NOT_ACHIEVED = 'NOT_ACHIEVED'
}

export interface IKPIItem {
  month: 1 | 2 | 3;
  focusArea: string;
  kpi: string;
  measurement: string;
  target: string;
  dueDate?: Date;
  
  // Employee updates
  actualOutcome?: string;
  evidence?: string[];
  employeeNotes?: string;
  achievementStatus: AchievementStatus;
  
  // Manager feedback
  managerFeedback?: string;
  managerRating?: number; // 1-5
  
  lastUpdatedBy?: Types.ObjectId;
  lastUpdatedAt?: Date;
}

export interface IKPIPlan extends Document {
  employeeId: Types.ObjectId;
  templateId?: Types.ObjectId;
  status: 'DRAFT' | 'PUBLISHED';
  kpis: IKPIItem[];
  customizations?: string;
  publishedAt?: Date;
  publishedBy?: Types.ObjectId;
  changeLog: {
    changedBy: Types.ObjectId;
    changeDate: Date;
    reason: string;
    changes: string;
  }[];
  createdAt: Date;
  updatedAt: Date;
}

const KPIItemSchema: Schema = new Schema({
  month: {
    type: Number,
    required: true,
    enum: [1, 2, 3],
  },
  focusArea: {
    type: String,
    required: true,
    trim: true,
  },
  kpi: {
    type: String,
    required: true,
    trim: true,
  },
  measurement: {
    type: String,
    required: true,
    trim: true,
  },
  target: {
    type: String,
    required: true,
    trim: true,
  },
  dueDate: {
    type: Date,
  },
  actualOutcome: {
    type: String,
    trim: true,
  },
  evidence: [{
    type: String,
  }],
  employeeNotes: {
    type: String,
    trim: true,
  },
  achievementStatus: {
    type: String,
    enum: Object.values(AchievementStatus),
    default: AchievementStatus.NOT_STARTED,
  },
  managerFeedback: {
    type: String,
    trim: true,
  },
  managerRating: {
    type: Number,
    min: 1,
    max: 5,
  },
  lastUpdatedBy: {
    type: Schema.Types.ObjectId,
    ref: 'User',
  },
  lastUpdatedAt: {
    type: Date,
  },
}, { _id: true });

const ChangeLogSchema: Schema = new Schema({
  changedBy: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  changeDate: {
    type: Date,
    default: Date.now,
  },
  reason: {
    type: String,
    required: true,
  },
  changes: {
    type: String,
    required: true,
  },
}, { _id: false });

const KPIPlanSchema: Schema = new Schema(
  {
    employeeId: {
      type: Schema.Types.ObjectId,
      ref: 'Employee',
      required: true,
      unique: true,
    },
    templateId: {
      type: Schema.Types.ObjectId,
      ref: 'KPITemplate',
    },
    status: {
      type: String,
      enum: ['DRAFT', 'PUBLISHED'],
      default: 'DRAFT',
    },
    kpis: {
      type: [KPIItemSchema],
      required: true,
    },
    customizations: {
      type: String,
      trim: true,
    },
    publishedAt: {
      type: Date,
    },
    publishedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    changeLog: {
      type: [ChangeLogSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
KPIPlanSchema.index({ employeeId: 1 });
KPIPlanSchema.index({ status: 1 });

export default mongoose.model<IKPIPlan>('KPIPlan', KPIPlanSchema);
