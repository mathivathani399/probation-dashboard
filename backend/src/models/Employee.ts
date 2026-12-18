import mongoose, { Schema, Document, Types } from 'mongoose';

export enum ProbationStatus {
  ACTIVE = 'ACTIVE',
  EXTENDED = 'EXTENDED',
  CONFIRMED = 'CONFIRMED',
  NOT_CONFIRMED = 'NOT_CONFIRMED',
  EXITED = 'EXITED'
}

export enum EmployeeType {
  FULL_TIME = 'FULL_TIME',
  INTERN_CONSULTANT = 'INTERN_CONSULTANT'
}

export interface IEmployee extends Document {
  employeeId: string;
  userId: Types.ObjectId;
  name: string;
  email: string;
  joiningDate: Date;
  department: string;
  role: string;
  team?: string;
  reportingManager: Types.ObjectId;
  hrOwner: Types.ObjectId;
  employeeType: EmployeeType;
  
  // Probation details
  probationEndDate: Date;
  actualProbationEndDate?: Date; // For extensions
  probationStatus: ProbationStatus;
  
  // Review dates
  month1ReviewDate: Date;
  month2ReviewDate: Date;
  month3ReviewDate: Date;
  
  // KPI setup
  kpiSetupStatus: 'PENDING' | 'DRAFT' | 'PUBLISHED';
  kpiTemplateId?: Types.ObjectId;
  kpiPlan?: Types.ObjectId;
  
  // Final decision
  managerRecommendation?: 'CONFIRM' | 'EXTEND' | 'NOT_CONFIRM';
  finalDecision?: 'CONFIRMED' | 'EXTENDED' | 'NOT_CONFIRMED' | 'EXITED';
  finalDecisionDate?: Date;
  finalDecisionRemarks?: string;
  
  // Extension details
  extensionReason?: string;
  extensionEndDate?: Date;
  
  // Additional training/calls
  briefingCallDate?: Date;
  trainingCompleted?: {
    name: string;
    completedDate: Date;
  }[];
  
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const EmployeeSchema: Schema = new Schema(
  {
    employeeId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    joiningDate: {
      type: Date,
      required: true,
    },
    department: {
      type: String,
      required: true,
      trim: true,
    },
    role: {
      type: String,
      required: true,
      trim: true,
    },
    team: {
      type: String,
      trim: true,
    },
    reportingManager: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    hrOwner: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    employeeType: {
      type: String,
      enum: Object.values(EmployeeType),
      default: EmployeeType.FULL_TIME,
    },
    probationEndDate: {
      type: Date,
      required: true,
    },
    actualProbationEndDate: {
      type: Date,
    },
    probationStatus: {
      type: String,
      enum: Object.values(ProbationStatus),
      default: ProbationStatus.ACTIVE,
    },
    month1ReviewDate: {
      type: Date,
      required: true,
    },
    month2ReviewDate: {
      type: Date,
      required: true,
    },
    month3ReviewDate: {
      type: Date,
      required: true,
    },
    kpiSetupStatus: {
      type: String,
      enum: ['PENDING', 'DRAFT', 'PUBLISHED'],
      default: 'PENDING',
    },
    kpiTemplateId: {
      type: Schema.Types.ObjectId,
      ref: 'KPITemplate',
    },
    kpiPlan: {
      type: Schema.Types.ObjectId,
      ref: 'KPIPlan',
    },
    managerRecommendation: {
      type: String,
      enum: ['CONFIRM', 'EXTEND', 'NOT_CONFIRM'],
    },
    finalDecision: {
      type: String,
      enum: ['CONFIRMED', 'EXTENDED', 'NOT_CONFIRMED', 'EXITED'],
    },
    finalDecisionDate: {
      type: Date,
    },
    finalDecisionRemarks: {
      type: String,
    },
    extensionReason: {
      type: String,
    },
    extensionEndDate: {
      type: Date,
    },
    briefingCallDate: {
      type: Date,
    },
    trainingCompleted: [{
      name: String,
      completedDate: Date,
    }],
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
EmployeeSchema.index({ employeeId: 1 });
EmployeeSchema.index({ email: 1 });
EmployeeSchema.index({ probationStatus: 1 });
EmployeeSchema.index({ reportingManager: 1 });
EmployeeSchema.index({ hrOwner: 1 });
EmployeeSchema.index({ department: 1 });

export default mongoose.model<IEmployee>('Employee', EmployeeSchema);
