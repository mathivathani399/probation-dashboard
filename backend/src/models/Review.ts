import mongoose, { Schema, Document, Types } from 'mongoose';

export enum ReviewStatus {
  PENDING = 'PENDING',
  COMPLETED = 'COMPLETED',
  OVERDUE = 'OVERDUE'
}

export enum OverallStatus {
  ON_TRACK = 'ON_TRACK',
  NEEDS_ATTENTION = 'NEEDS_ATTENTION',
  AT_RISK = 'AT_RISK'
}

export interface IActionItem {
  description: string;
  owner: Types.ObjectId;
  deadline: Date;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
  completedDate?: Date;
}

export interface IReview extends Document {
  employeeId: Types.ObjectId;
  month: 1 | 2 | 3;
  dueDate: Date;
  actualDate?: Date;
  status: ReviewStatus;
  
  // Participants
  hrParticipant: Types.ObjectId;
  managerParticipant: Types.ObjectId;
  employeeParticipant: Types.ObjectId;
  
  // Review content
  employeeSelfUpdate?: string;
  managerAssessment?: string;
  hrNotes?: string;
  
  // KPI outcomes
  kpiOutcomes?: {
    kpiId: Types.ObjectId;
    achieved: boolean;
    notes?: string;
  }[];
  
  overallStatus?: OverallStatus;
  
  // Action items
  actionItems: IActionItem[];
  
  // Review completion
  completedBy?: Types.ObjectId;
  completedAt?: Date;
  employeeAcknowledged: boolean;
  acknowledgementDate?: Date;
  
  // Reopening
  reopened: boolean;
  reopenReason?: string;
  reopenedBy?: Types.ObjectId;
  reopenedAt?: Date;
  originalVersion?: any;
  
  createdAt: Date;
  updatedAt: Date;
}

const ActionItemSchema: Schema = new Schema({
  description: {
    type: String,
    required: true,
    trim: true,
  },
  owner: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  deadline: {
    type: Date,
    required: true,
  },
  status: {
    type: String,
    enum: ['PENDING', 'IN_PROGRESS', 'COMPLETED'],
    default: 'PENDING',
  },
  completedDate: {
    type: Date,
  },
}, { _id: true });

const ReviewSchema: Schema = new Schema(
  {
    employeeId: {
      type: Schema.Types.ObjectId,
      ref: 'Employee',
      required: true,
    },
    month: {
      type: Number,
      required: true,
      enum: [1, 2, 3],
    },
    dueDate: {
      type: Date,
      required: true,
    },
    actualDate: {
      type: Date,
    },
    status: {
      type: String,
      enum: Object.values(ReviewStatus),
      default: ReviewStatus.PENDING,
    },
    hrParticipant: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    managerParticipant: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    employeeParticipant: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    employeeSelfUpdate: {
      type: String,
      trim: true,
    },
    managerAssessment: {
      type: String,
      trim: true,
    },
    hrNotes: {
      type: String,
      trim: true,
    },
    kpiOutcomes: [{
      kpiId: {
        type: Schema.Types.ObjectId,
        required: true,
      },
      achieved: {
        type: Boolean,
        required: true,
      },
      notes: String,
    }],
    overallStatus: {
      type: String,
      enum: Object.values(OverallStatus),
    },
    actionItems: {
      type: [ActionItemSchema],
      default: [],
    },
    completedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    completedAt: {
      type: Date,
    },
    employeeAcknowledged: {
      type: Boolean,
      default: false,
    },
    acknowledgementDate: {
      type: Date,
    },
    reopened: {
      type: Boolean,
      default: false,
    },
    reopenReason: {
      type: String,
    },
    reopenedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    reopenedAt: {
      type: Date,
    },
    originalVersion: {
      type: Schema.Types.Mixed,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for unique review per employee per month
ReviewSchema.index({ employeeId: 1, month: 1 }, { unique: true });
ReviewSchema.index({ status: 1 });
ReviewSchema.index({ dueDate: 1 });

export default mongoose.model<IReview>('Review', ReviewSchema);
