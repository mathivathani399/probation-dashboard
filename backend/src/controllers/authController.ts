import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { verifyGoogleToken } from '../config/google';
import User, { IUser, UserRole } from '../models/User';
import Employee, { ProbationStatus } from '../models/Employee';
import KPITemplate from '../models/KPITemplate';
import KPIPlan, { AchievementStatus } from '../models/KPIPlan';
import Review, { ReviewStatus, OverallStatus } from '../models/Review';
import Notification, { NotificationType } from '../models/Notification';
import { calculateReviewDates } from '../utils/dateUtils';
import { AuthRequest } from '../middleware/auth';

const buildAuthResponse = (user: IUser) => {
  const token = jwt.sign(
    { userId: user._id, email: user.email, role: user.role },
    process.env.JWT_SECRET || 'secret',
    { expiresIn: (process.env.JWT_EXPIRES_IN || '7d') as jwt.SignOptions['expiresIn'] }
  );

  return {
    token,
    user: {
      id: user._id,
      email: user.email,
      name: user.name,
      picture: user.picture,
      role: user.role,
      department: user.department,
      employeeId: user.employeeId,
    },
  };
};

export const googleLogin = async (req: Request, res: Response): Promise<void> => {
  try {
    const { token } = req.body;

    if (!token) {
      res.status(400).json({ error: 'Token is required' });
      return;
    }

    // Verify Google token and extract user info
    const googleUser = await verifyGoogleToken(token);

    // Find or create user
    let user = await User.findOne({ email: googleUser.email });

    if (!user) {
      user = await User.create({
        email: googleUser.email,
        name: googleUser.name,
        googleId: googleUser.googleId,
        picture: googleUser.picture,
      });
    } else {
      // Update user info if changed
      if (googleUser.name) {
        user.name = googleUser.name;
      }
      user.picture = googleUser.picture;
      user.googleId = googleUser.googleId;
      await user.save();
    }

    res.json(buildAuthResponse(user));
  } catch (error: any) {
    console.error('Google login error:', error);
    res.status(400).json({ error: error.message || 'Authentication failed' });
  }
};

const DEV_USERS: Record<UserRole, { email: string; name: string; googleId: string }> = {
  [UserRole.HR]: {
    email: 'dev-hr@mobisy.com',
    name: 'Dev HR Admin',
    googleId: 'dev-google-hr',
  },
  [UserRole.MANAGER]: {
    email: 'dev-manager@mobisy.com',
    name: 'Dev Manager',
    googleId: 'dev-google-manager',
  },
  [UserRole.EMPLOYEE]: {
    email: 'dev-employee@mobisy.com',
    name: 'Dev Employee',
    googleId: 'dev-google-employee',
  },
};

export const devLogin = async (req: Request, res: Response): Promise<void> => {
  if (process.env.NODE_ENV !== 'development') {
    res.status(403).json({ error: 'Dev login is only available in development mode' });
    return;
  }

  try {
    const requestedRole = (req.body?.role as UserRole) || UserRole.HR;
    if (!Object.values(UserRole).includes(requestedRole)) {
      res.status(400).json({ error: 'Invalid role' });
      return;
    }

    const profile = DEV_USERS[requestedRole];
    let user = await User.findOne({ email: profile.email });

    if (!user) {
      user = await User.create({
        email: profile.email,
        name: profile.name,
        googleId: profile.googleId,
        role: requestedRole,
      });
    } else if (user.role !== requestedRole) {
      user.role = requestedRole;
      await user.save();
    }

    res.json(buildAuthResponse(user));
  } catch (error: any) {
    console.error('Dev login error:', error);
    res.status(500).json({ error: error.message || 'Dev login failed' });
  }
};

export const devSeed = async (_req: Request, res: Response): Promise<void> => {
  if (process.env.NODE_ENV !== 'development') {
    res.status(403).json({ error: 'Dev seed is only available in development mode' });
    return;
  }

  try {
    // Ensure dev users exist
    const ensureUser = async (role: UserRole, email: string, name: string, googleId: string, department: string) => {
      let u = await User.findOne({ email });
      if (!u) {
        u = await User.create({ email, name, googleId, role, department });
      }
      return u;
    };

    const hrUser = await ensureUser(UserRole.HR, 'dev-hr@mobisy.com', 'Dev HR Admin', 'dev-google-hr', 'People & Culture');
    const managerUser = await ensureUser(UserRole.MANAGER, 'dev-manager@mobisy.com', 'Dev Manager', 'dev-google-manager', 'Customer Success');
    const empUser1 = await ensureUser(UserRole.EMPLOYEE, 'dev-employee@mobisy.com', 'Dev Employee', 'dev-google-employee', 'Customer Success');
    const empUser2 = await ensureUser(UserRole.EMPLOYEE, 'aarav.sharma@mobisy.com', 'Aarav Sharma', 'dev-google-aarav', 'Engineering');
    const empUser3 = await ensureUser(UserRole.EMPLOYEE, 'priya.nair@mobisy.com', 'Priya Nair', 'dev-google-priya', 'Customer Success');
    const empUser4 = await ensureUser(UserRole.EMPLOYEE, 'rohan.verma@mobisy.com', 'Rohan Verma', 'dev-google-rohan', 'Sales');

    const existingCount = await Employee.countDocuments({ isActive: true });
    if (existingCount > 0) {
      res.json({ message: 'Sample data already exists', employees: existingCount });
      return;
    }

    // Create KPI Templates
    const csTemplate = await KPITemplate.create({
      name: 'Customer Success Executive - Standard',
      role: 'Customer Success Executive',
      department: 'Customer Success',
      description: '3-month onboarding and portfolio ramp-up KPIs for Customer Success.',
      version: 1,
      isActive: true,
      createdBy: hrUser._id,
      kpis: [
        { month: 1, focusArea: 'Product Mastery', kpi: 'Complete Bizom product certification', measurement: 'Certification score', target: '>= 85%' },
        { month: 1, focusArea: 'Shadowing', kpi: 'Shadow senior CSM on client calls', measurement: 'Number of calls shadowed', target: '10 calls' },
        { month: 2, focusArea: 'Customer Demos', kpi: 'Conduct independent customer demos', measurement: 'Completed demos', target: '3 customer demos' },
        { month: 2, focusArea: 'Account Health', kpi: 'Publish weekly account health summaries', measurement: 'On-time reports', target: '4 weekly reports' },
        { month: 3, focusArea: 'Portfolio Ownership', kpi: 'Independently manage assigned accounts', measurement: 'CSAT & renewal readiness', target: 'CSAT >= 4.2/5' },
      ],
    });

    await KPITemplate.create({
      name: 'Software Engineer - Standard',
      role: 'Software Engineer',
      department: 'Engineering',
      description: '3-month engineering onboarding KPIs.',
      version: 1,
      isActive: true,
      createdBy: hrUser._id,
      kpis: [
        { month: 1, focusArea: 'Codebase Onboarding', kpi: 'Set up local dev environment & ship first PR', measurement: 'Merged PRs', target: '2 PRs merged' },
        { month: 2, focusArea: 'Feature Delivery', kpi: 'Deliver assigned sprint stories independently', measurement: 'Story completion rate', target: '>= 90%' },
        { month: 3, focusArea: 'Quality & Ownership', kpi: 'Own a production module with unit tests', measurement: 'Test coverage & zero P1 bugs', target: '>= 80% coverage' },
      ],
    });

    const daysAgo = (d: number) => {
      const dt = new Date();
      dt.setDate(dt.getDate() - d);
      return dt;
    };
    const daysFromNow = (d: number) => {
      const dt = new Date();
      dt.setDate(dt.getDate() + d);
      return dt;
    };

    // 1. Dev Employee (Month 2, Published KPI Plan, M1 completed ON_TRACK, M2 due in 4 days)
    const dates1 = calculateReviewDates(daysAgo(45));
    const emp1 = await Employee.create({
      employeeId: 'BIZ-101',
      userId: empUser1._id,
      email: empUser1.email,
      name: empUser1.name,
      joiningDate: daysAgo(45),
      department: 'Customer Success',
      role: 'Customer Success Executive',
      team: 'Enterprise Accounts',
      reportingManager: managerUser._id,
      hrOwner: hrUser._id,
      employeeType: 'FULL_TIME',
      probationEndDate: dates1.probationEndDate,
      probationStatus: ProbationStatus.ACTIVE,
      month1ReviewDate: dates1.month1ReviewDate,
      month2ReviewDate: daysFromNow(4),
      month3ReviewDate: dates1.month3ReviewDate,
      kpiSetupStatus: 'PUBLISHED',
    });

    const plan1 = await KPIPlan.create({
      employeeId: emp1._id,
      templateId: csTemplate._id,
      status: 'PUBLISHED',
      publishedAt: daysAgo(40),
      publishedBy: managerUser._id,
      kpis: csTemplate.kpis.map((k, idx) => ({
        month: k.month,
        focusArea: k.focusArea,
        kpi: k.kpi,
        measurement: k.measurement,
        target: k.target,
        dueDate: k.month === 1 ? dates1.month1ReviewDate : k.month === 2 ? daysFromNow(4) : dates1.month3ReviewDate,
        achievementStatus: idx < 2 ? AchievementStatus.ACHIEVED : idx === 2 ? AchievementStatus.IN_PROGRESS : AchievementStatus.NOT_STARTED,
        actualOutcome: idx < 2 ? 'Completed ahead of schedule' : idx === 2 ? '2 of 3 demos completed' : '',
        managerFeedback: idx < 2 ? 'Strong start and quick ramp-up.' : '',
      })),
    });
    emp1.kpiPlan = plan1._id;
    await emp1.save();

    await Review.create([
      {
        employeeId: emp1._id,
        month: 1,
        dueDate: dates1.month1ReviewDate,
        actualDate: daysAgo(14),
        status: ReviewStatus.COMPLETED,
        hrParticipant: hrUser._id,
        managerParticipant: managerUser._id,
        employeeParticipant: empUser1._id,
        employeeSelfUpdate: 'Completed product certification (92%) and shadowed 11 client calls.',
        managerAssessment: 'Exceeded expectations in Month 1.',
        hrNotes: 'Good cultural fit and proactive communication.',
        overallStatus: OverallStatus.ON_TRACK,
        completedBy: hrUser._id,
        completedAt: daysAgo(14),
        employeeAcknowledged: true,
        acknowledgementDate: daysAgo(13),
        actionItems: [{ description: 'Lead 3 customer demos in Month 2', owner: empUser1._id, deadline: daysFromNow(4), status: 'IN_PROGRESS' }],
      },
      {
        employeeId: emp1._id,
        month: 2,
        dueDate: daysFromNow(4),
        status: ReviewStatus.PENDING,
        hrParticipant: hrUser._id,
        managerParticipant: managerUser._id,
        employeeParticipant: empUser1._id,
        employeeSelfUpdate: 'Conducted 2 demos so far; 3rd demo scheduled for tomorrow.',
      },
      {
        employeeId: emp1._id,
        month: 3,
        dueDate: dates1.month3ReviewDate,
        status: ReviewStatus.PENDING,
        hrParticipant: hrUser._id,
        managerParticipant: managerUser._id,
        employeeParticipant: empUser1._id,
      },
    ]);

    // 2. Aarav Sharma (Month 1, KPI Setup PENDING)
    const dates2 = calculateReviewDates(daysAgo(10));
    const emp2 = await Employee.create({
      employeeId: 'BIZ-102',
      userId: empUser2._id,
      email: empUser2.email,
      name: empUser2.name,
      joiningDate: daysAgo(10),
      department: 'Engineering',
      role: 'Software Engineer',
      team: 'Platform Core',
      reportingManager: managerUser._id,
      hrOwner: hrUser._id,
      probationEndDate: dates2.probationEndDate,
      probationStatus: ProbationStatus.ACTIVE,
      month1ReviewDate: dates2.month1ReviewDate,
      month2ReviewDate: dates2.month2ReviewDate,
      month3ReviewDate: dates2.month3ReviewDate,
      kpiSetupStatus: 'PENDING',
    });
    await Review.create([1, 2, 3].map((m) => ({
      employeeId: emp2._id,
      month: m,
      dueDate: dates2[`month${m}ReviewDate` as keyof typeof dates2],
      hrParticipant: hrUser._id,
      managerParticipant: managerUser._id,
      employeeParticipant: empUser2._id,
      status: ReviewStatus.PENDING,
    })));

    // 3. Priya Nair (Month 2, KPI DRAFT, M1 OVERDUE)
    const dates3 = calculateReviewDates(daysAgo(40));
    const emp3 = await Employee.create({
      employeeId: 'BIZ-103',
      userId: empUser3._id,
      email: empUser3.email,
      name: empUser3.name,
      joiningDate: daysAgo(40),
      department: 'Customer Success',
      role: 'Customer Success Executive',
      team: 'SMB Accounts',
      reportingManager: managerUser._id,
      hrOwner: hrUser._id,
      probationEndDate: dates3.probationEndDate,
      probationStatus: ProbationStatus.ACTIVE,
      month1ReviewDate: daysAgo(5),
      month2ReviewDate: daysFromNow(20),
      month3ReviewDate: dates3.month3ReviewDate,
      kpiSetupStatus: 'DRAFT',
    });
    const plan3 = await KPIPlan.create({
      employeeId: emp3._id,
      templateId: csTemplate._id,
      status: 'DRAFT',
      kpis: csTemplate.kpis.map((k) => ({
        month: k.month,
        focusArea: k.focusArea,
        kpi: k.kpi,
        measurement: k.measurement,
        target: k.target,
        achievementStatus: AchievementStatus.NOT_STARTED,
      })),
    });
    emp3.kpiPlan = plan3._id;
    await emp3.save();
    await Review.create([
      { employeeId: emp3._id, month: 1, dueDate: daysAgo(5), status: ReviewStatus.OVERDUE, hrParticipant: hrUser._id, managerParticipant: managerUser._id, employeeParticipant: empUser3._id },
      { employeeId: emp3._id, month: 2, dueDate: daysFromNow(20), status: ReviewStatus.PENDING, hrParticipant: hrUser._id, managerParticipant: managerUser._id, employeeParticipant: empUser3._id },
      { employeeId: emp3._id, month: 3, dueDate: dates3.month3ReviewDate, status: ReviewStatus.PENDING, hrParticipant: hrUser._id, managerParticipant: managerUser._id, employeeParticipant: empUser3._id },
    ]);

    // 4. Rohan Verma (Month 3, NEEDS_ATTENTION, probation ending soon)
    const emp4 = await Employee.create({
      employeeId: 'BIZ-104',
      userId: empUser4._id,
      email: empUser4.email,
      name: empUser4.name,
      joiningDate: daysAgo(170),
      department: 'Sales',
      role: 'Account Executive',
      team: 'West Region',
      reportingManager: managerUser._id,
      hrOwner: hrUser._id,
      probationEndDate: daysFromNow(10),
      probationStatus: ProbationStatus.ACTIVE,
      month1ReviewDate: daysAgo(140),
      month2ReviewDate: daysAgo(110),
      month3ReviewDate: daysFromNow(3),
      kpiSetupStatus: 'PUBLISHED',
    });
    await Review.create([
      { employeeId: emp4._id, month: 1, dueDate: daysAgo(140), actualDate: daysAgo(139), status: ReviewStatus.COMPLETED, overallStatus: OverallStatus.ON_TRACK, hrParticipant: hrUser._id, managerParticipant: managerUser._id, employeeParticipant: empUser4._id, employeeAcknowledged: true },
      { employeeId: emp4._id, month: 2, dueDate: daysAgo(110), actualDate: daysAgo(108), status: ReviewStatus.COMPLETED, overallStatus: OverallStatus.NEEDS_ATTENTION, managerAssessment: 'Pipeline generation needs improvement.', hrParticipant: hrUser._id, managerParticipant: managerUser._id, employeeParticipant: empUser4._id, employeeAcknowledged: true },
      { employeeId: emp4._id, month: 3, dueDate: daysFromNow(3), status: ReviewStatus.PENDING, hrParticipant: hrUser._id, managerParticipant: managerUser._id, employeeParticipant: empUser4._id },
    ]);

    // Sample Notifications
    await Notification.create([
      {
        recipient: managerUser._id,
        type: NotificationType.KPI_SETUP_INITIATED,
        title: 'KPI Setup Pending Publish',
        message: 'Priya Nair has a Draft KPI plan waiting for customization and publishing.',
        relatedEmployee: emp3._id,
        actionUrl: `/employees/${emp3._id}`,
      },
      {
        recipient: hrUser._id,
        type: NotificationType.REVIEW_OVERDUE,
        title: 'Month 1 Review Overdue',
        message: 'Priya Nair Month 1 review is overdue by 5 days.',
        relatedEmployee: emp3._id,
        actionUrl: `/employees/${emp3._id}`,
      },
      {
        recipient: empUser1._id,
        type: NotificationType.REVIEW_APPROACHING,
        title: 'Month 2 Review Approaching',
        message: 'Your Month 2 probation review is due in 4 days. Please update your KPI progress.',
        relatedEmployee: emp1._id,
        actionUrl: '/',
      },
    ]);

    res.json({ message: 'Sample data seeded successfully', employees: 4 });
  } catch (error: any) {
    console.error('Dev seed error:', error);
    res.status(500).json({ error: error.message });
  }
};

export const getProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = await User.findById(req.user._id).select('-__v');
    
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.json(user);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
