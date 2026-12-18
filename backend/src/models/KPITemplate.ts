import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IKPI {
  month: 1 | 2 | 3;
  focusArea: string;
  kpi: string;
  measurement: string;
  target: string;
  dueDate?: Date;
}

export interface IKPITemplate extends Document {
  name: string;
  role: string;
  department?: string;
  description?: string;
  kpis: IKPI[];
  version: number;
  isActive: boolean;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const KPISchema: Schema = new Schema({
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
}, { _id: false });

const KPITemplateSchema: Schema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    role: {
      type: String,
      required: true,
      trim: true,
    },
    department: {
      type: String,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    kpis: {
      type: [KPISchema],
      required: true,
      validate: {
        validator: function(kpis: IKPI[]) {
          return kpis.length > 0;
        },
        message: 'At least one KPI is required',
      },
    },
    version: {
      type: Number,
      default: 1,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
KPITemplateSchema.index({ role: 1, isActive: 1 });
KPITemplateSchema.index({ department: 1 });

export default mongoose.model<IKPITemplate>('KPITemplate', KPITemplateSchema);
