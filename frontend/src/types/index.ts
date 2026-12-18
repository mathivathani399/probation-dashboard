export enum UserRole {
  HR = 'HR',
  MANAGER = 'MANAGER',
  EMPLOYEE = 'EMPLOYEE'
}

export interface User {
  id: string
  email: string
  name: string
  picture?: string
  role: UserRole
  department?: string
  employeeId?: string
}

export enum ProbationStatus {
  ACTIVE = 'ACTIVE',
  EXTENDED = 'EXTENDED',
  CONFIRMED = 'CONFIRMED',
  NOT_CONFIRMED = 'NOT_CONFIRMED',
  EXITED = 'EXITED'
}

export interface Employee {
  _id: string
  employeeId: string
  name: string
  email: string
  joiningDate: string
  department: string
  role: string
  team?: string
  reportingManager: User
  hrOwner: User
  probationEndDate: string
  probationStatus: ProbationStatus
  month1ReviewDate: string
  month2ReviewDate: string
  month3ReviewDate: string
  kpiSetupStatus: 'PENDING' | 'DRAFT' | 'PUBLISHED'
  finalDecision?: string
  finalDecisionDate?: string
}

export interface KPITemplate {
  _id: string
  name: string
  role: string
  department?: string
  description?: string
  kpis: KPI[]
  version: number
  isActive: boolean
  createdBy: User
  createdAt: string
}

export interface KPI {
  month: 1 | 2 | 3
  focusArea: string
  kpi: string
  measurement: string
  target: string
  dueDate?: string
}

export interface KPIPlan {
  _id: string
  employeeId: string
  status: 'DRAFT' | 'PUBLISHED'
  kpis: KPIItem[]
  publishedAt?: string
}

export interface KPIItem extends KPI {
  _id: string
  actualOutcome?: string
  evidence?: string[]
  employeeNotes?: string
  achievementStatus: 'NOT_STARTED' | 'IN_PROGRESS' | 'ACHIEVED' | 'PARTIALLY_ACHIEVED' | 'NOT_ACHIEVED'
  managerFeedback?: string
  managerRating?: number
}

export interface Review {
  _id: string
  employeeId: string
  month: 1 | 2 | 3
  dueDate: string
  actualDate?: string
  status: 'PENDING' | 'COMPLETED' | 'OVERDUE'
  employeeSelfUpdate?: string
  managerAssessment?: string
  hrNotes?: string
  overallStatus?: 'ON_TRACK' | 'NEEDS_ATTENTION' | 'AT_RISK'
  actionItems: ActionItem[]
  employeeAcknowledged: boolean
  acknowledgementDate?: string
}

export interface ActionItem {
  _id: string
  description: string
  owner: User
  deadline: string
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED'
  completedDate?: string
}

export interface Notification {
  _id: string
  type: string
  title: string
  message: string
  relatedEmployee?: Employee
  actionUrl?: string
  read: boolean
  createdAt: string
}

export interface DashboardStats {
  currentlyOnProbation: number
  byMonth: {
    month1: number
    month2: number
    month3: number
  }
  kpiSetupPending: number
  reviews: {
    due: number
    overdue: number
  }
  status: {
    onTrack: number
    needsAttention: number
    atRisk: number
  }
  confirmationsDue: number
}
