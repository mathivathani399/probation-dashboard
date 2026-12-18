import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import Employee, { ProbationStatus } from '../models/Employee';
import User, { UserRole } from '../models/User';
import Review, { ReviewStatus } from '../models/Review';
import KPIPlan from '../models/KPIPlan';
import Notification, { NotificationType } from '../models/Notification';
import { calculateReviewDates } from '../utils/dateUtils';
import { createNotification } from '../services/notificationService';

export const createEmployee = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      employeeId,
      email,
      name,
      joiningDate,
      department,
      role,
      team,
      reportingManagerId,
      employeeType,
      briefingCallDate
    } = req.body;

    // Validate required fields
    if (!employeeId || !email || !name || !joiningDate || !department || !role || !reportingManagerId) {
      res.status(400).json({ error: 'Missing required fields' });
      return;
    }

    // Check if employee already exists
    const existingEmployee = await Employee.findOne({ employeeId });
    if (existingEmployee) {
      res.status(400).json({ error: 'Employee ID already exists' });
      return;
    }

    // Find or create user account
    let user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      user = await User.create({
        email: email.toLowerCase().trim(),
        name: name.trim(),
        googleId: `pending-${email.toLowerCase().trim()}-${Date.now()}`,
        role: UserRole.EMPLOYEE,
        department,
        employeeId,
      });
    }

    // Calculate review dates and probation end date
    const dates = calculateReviewDates(new Date(joiningDate));

    // Create employee record
    const employee = await Employee.create({
      employeeId,
      userId: user._id,
      email,
      name,
      joiningDate: new Date(joiningDate),
      department,
      role,
      team,
      reportingManager: reportingManagerId,
      hrOwner: req.user._id,
      employeeType,
      probationEndDate: dates.probationEndDate,
      month1ReviewDate: dates.month1ReviewDate,
      month2ReviewDate: dates.month2ReviewDate,
      month3ReviewDate: dates.month3ReviewDate,
      briefingCallDate: briefingCallDate ? new Date(briefingCallDate) : undefined,
    });

    // Create review records for all 3 months
    const reviews = await Promise.all([1, 2, 3].map(month => 
      Review.create({
        employeeId: employee._id,
        month,
        dueDate: dates[`month${month}ReviewDate` as keyof typeof dates],
        hrParticipant: req.user._id,
        managerParticipant: reportingManagerId,
        employeeParticipant: user._id,
        status: ReviewStatus.PENDING,
      })
    ));

    res.status(201).json({ employee, reviews });
  } catch (error: any) {
    console.error('Create employee error:', error);
    res.status(500).json({ error: error.message });
  }
};

export const getAllEmployees = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      status,
      department,
      role,
      manager,
      month,
      kpiSetupStatus,
      search
    } = req.query;

    const filter: any = { isActive: true };

    // If manager, only show their employees
    if (req.user.role === UserRole.MANAGER) {
      filter.reportingManager = req.user._id;
    } else if (manager) {
      filter.reportingManager = manager;
    }

    if (status) filter.probationStatus = status;
    if (department) filter.department = department;
    if (role) filter.role = { $regex: role, $options: 'i' };
    if (kpiSetupStatus) filter.kpiSetupStatus = kpiSetupStatus;
    
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { employeeId: { $regex: search, $options: 'i' } },
      ];
    }

    // Calculate month filter if provided
    if (month) {
      // This is a simplified filter - you may want to refine based on exact requirements
      filter.probationStatus = ProbationStatus.ACTIVE;
    }

    const employees = await Employee.find(filter)
      .populate('userId', 'name email picture')
      .populate('reportingManager', 'name email')
      .populate('hrOwner', 'name email')
      .sort({ joiningDate: -1 })
      .lean();

    const employeeIds = employees.map((e) => e._id);
    const allReviews = await Review.find({ employeeId: { $in: employeeIds } })
      .select('employeeId month dueDate status overallStatus actualDate employeeAcknowledged')
      .sort({ month: 1 })
      .lean();

    const reviewsByEmp = new Map<string, any[]>();
    for (const r of allReviews) {
      const key = r.employeeId.toString();
      if (!reviewsByEmp.has(key)) reviewsByEmp.set(key, []);
      reviewsByEmp.get(key)!.push(r);
    }

    const enriched = employees.map((emp) => {
      const empReviews = reviewsByEmp.get(emp._id.toString()) || [];
      const completedWithStatus = [...empReviews]
        .reverse()
        .find((r) => r.overallStatus);
      return {
        ...emp,
        reviews: empReviews,
        latestOverallStatus: completedWithStatus?.overallStatus || null,
      };
    });

    res.json({ employees: enriched, total: enriched.length });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getEmployeeById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const employee = await Employee.findById(id)
      .populate('userId', 'name email picture')
      .populate('reportingManager', 'name email')
      .populate('hrOwner', 'name email')
      .populate('kpiPlan');

    if (!employee) {
      res.status(404).json({ error: 'Employee not found' });
      return;
    }

    // Authorization check
    const isHR = req.user.role === UserRole.HR;
    const isManager = req.user._id.toString() === employee.reportingManager._id.toString();
    const isEmployee = req.user._id.toString() === employee.userId.toString();

    if (!isHR && !isManager && !isEmployee) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    // Get reviews
    const reviews = await Review.find({ employeeId: id })
      .populate('hrParticipant', 'name email')
      .populate('managerParticipant', 'name email')
      .populate('employeeParticipant', 'name email')
      .sort({ month: 1 });

    res.json({ employee, reviews });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getMyProbation = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const employee = await Employee.findOne({ userId: req.user._id })
      .populate('reportingManager', 'name email')
      .populate('hrOwner', 'name email')
      .populate('kpiPlan');

    if (!employee) {
      res.status(404).json({ error: 'No probation record found' });
      return;
    }

    const reviews = await Review.find({ employeeId: employee._id })
      .sort({ month: 1 });

    res.json({ employee, reviews });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const updateEmployee = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // Prevent updating certain fields
    delete updates.employeeId;
    delete updates.userId;
    delete updates.probationStatus;

    const employee = await Employee.findByIdAndUpdate(
      id,
      updates,
      { new: true, runValidators: true }
    ).populate('reportingManager hrOwner userId', 'name email');

    if (!employee) {
      res.status(404).json({ error: 'Employee not found' });
      return;
    }

    res.json(employee);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const closeEmployeeProbation = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { decision, remarks, extensionEndDate, extensionReason } = req.body;

    if (!['CONFIRMED', 'EXTENDED', 'NOT_CONFIRMED', 'EXITED'].includes(decision)) {
      res.status(400).json({ error: 'Invalid decision' });
      return;
    }

    const employee = await Employee.findById(id);
    if (!employee) {
      res.status(404).json({ error: 'Employee not found' });
      return;
    }

    employee.finalDecision = decision;
    employee.finalDecisionDate = new Date();
    employee.finalDecisionRemarks = remarks;
    employee.probationStatus = decision;

    if (decision === 'EXTENDED') {
      if (!extensionEndDate || !extensionReason) {
        res.status(400).json({ error: 'Extension requires end date and reason' });
        return;
      }
      employee.extensionEndDate = new Date(extensionEndDate);
      employee.extensionReason = extensionReason;
      employee.actualProbationEndDate = new Date(extensionEndDate);
    }

    if (decision === 'CONFIRMED' || decision === 'NOT_CONFIRMED' || decision === 'EXITED') {
      employee.isActive = decision === 'CONFIRMED';
    }

    await employee.save();

    // Notify stakeholders
    await createNotification({
      recipient: employee.reportingManager,
      type: NotificationType.FINAL_DECISION_RECORDED,
      title: 'Probation Decision Recorded',
      message: `Probation decision for ${employee.name}: ${decision}`,
      relatedEmployee: employee._id,
    });

    res.json(employee);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const deleteEmployee = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const employee = await Employee.findById(id);

    if (!employee) {
      res.status(404).json({ error: 'Employee not found' });
      return;
    }

    await Promise.all([
      Review.deleteMany({ employeeId: employee._id }),
      KPIPlan.deleteMany({ employeeId: employee._id }),
      Notification.deleteMany({ relatedEmployee: employee._id }),
      Employee.findByIdAndDelete(employee._id),
    ]);

    res.json({ message: 'Employee removed successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
