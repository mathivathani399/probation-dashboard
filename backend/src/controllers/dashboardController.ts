import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import Employee, { ProbationStatus } from '../models/Employee';
import Review, { ReviewStatus } from '../models/Review';
import { daysUntilDate } from '../utils/dateUtils';

export const getHRDashboard = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { month } = req.query;

    // Currently on probation
    const currentlyOnProbation = await Employee.countDocuments({
      probationStatus: { $in: [ProbationStatus.ACTIVE, ProbationStatus.EXTENDED] },
      isActive: true,
    });

    // Count by month (approximate based on joining date)
    const today = new Date();
    const oneMonthAgo = new Date(today);
    oneMonthAgo.setMonth(today.getMonth() - 1);
    const twoMonthsAgo = new Date(today);
    twoMonthsAgo.setMonth(today.getMonth() - 2);
    const threeMonthsAgo = new Date(today);
    threeMonthsAgo.setMonth(today.getMonth() - 3);

    const month1Count = await Employee.countDocuments({
      probationStatus: ProbationStatus.ACTIVE,
      joiningDate: { $gte: twoMonthsAgo, $lt: oneMonthAgo },
      isActive: true,
    });

    const month2Count = await Employee.countDocuments({
      probationStatus: ProbationStatus.ACTIVE,
      joiningDate: { $gte: threeMonthsAgo, $lt: twoMonthsAgo },
      isActive: true,
    });

    const month3Count = await Employee.countDocuments({
      probationStatus: ProbationStatus.ACTIVE,
      joiningDate: { $lt: threeMonthsAgo },
      probationEndDate: { $gte: today },
      isActive: true,
    });

    // KPI setup pending
    const kpiSetupPending = await Employee.countDocuments({
      kpiSetupStatus: 'PENDING',
      isActive: true,
      probationStatus: { $in: [ProbationStatus.ACTIVE, ProbationStatus.EXTENDED] },
    });

    // Reviews due/overdue
    const sevenDaysFromNow = new Date(today);
    sevenDaysFromNow.setDate(today.getDate() + 7);

    const reviewsDue = await Review.countDocuments({
      status: ReviewStatus.PENDING,
      dueDate: { $gte: today, $lte: sevenDaysFromNow },
    });

    const reviewsOverdue = await Review.countDocuments({
      status: { $in: [ReviewStatus.PENDING, ReviewStatus.OVERDUE] },
      dueDate: { $lt: today },
    });

    // Status breakdown
    const onTrack = await Review.countDocuments({
      overallStatus: 'ON_TRACK',
    });

    const needsAttention = await Review.countDocuments({
      overallStatus: 'NEEDS_ATTENTION',
    });

    const atRisk = await Review.countDocuments({
      overallStatus: 'AT_RISK',
    });

    // Confirmations due (this or selected month)
    let confirmationsDue = 0;
    if (month) {
      const selectedMonth = new Date(month as string);
      const nextMonth = new Date(selectedMonth);
      nextMonth.setMonth(selectedMonth.getMonth() + 1);
      
      confirmationsDue = await Employee.countDocuments({
        probationStatus: ProbationStatus.ACTIVE,
        probationEndDate: { $gte: selectedMonth, $lt: nextMonth },
        isActive: true,
      });
    } else {
      const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);
      confirmationsDue = await Employee.countDocuments({
        probationStatus: ProbationStatus.ACTIVE,
        probationEndDate: { $gte: today, $lte: endOfMonth },
        isActive: true,
      });
    }

    res.json({
      currentlyOnProbation,
      byMonth: {
        month1: month1Count,
        month2: month2Count,
        month3: month3Count,
      },
      kpiSetupPending,
      reviews: {
        due: reviewsDue,
        overdue: reviewsOverdue,
      },
      status: {
        onTrack,
        needsAttention,
        atRisk,
      },
      confirmationsDue,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getManagerDashboard = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    // Get employees under this manager
    const employees = await Employee.find({
      reportingManager: req.user._id,
      isActive: true,
      probationStatus: { $in: [ProbationStatus.ACTIVE, ProbationStatus.EXTENDED] },
    }).populate('userId', 'name email picture');

    const employeeIds = employees.map(e => e._id);

    // Upcoming reviews
    const today = new Date();
    const thirtyDaysFromNow = new Date(today);
    thirtyDaysFromNow.setDate(today.getDate() + 30);

    const upcomingReviews = await Review.find({
      employeeId: { $in: employeeIds },
      status: ReviewStatus.PENDING,
      dueDate: { $gte: today, $lte: thirtyDaysFromNow },
    }).populate('employeeId', 'name employeeId')
      .sort({ dueDate: 1 });

    // KPI plans pending publish
    const kpiPendingEmployees = employees.filter(e => e.kpiSetupStatus !== 'PUBLISHED');

    // Probations ending soon (30 days)
    const probationsEndingSoon = employees.filter(e => {
      const daysUntil = daysUntilDate(e.probationEndDate);
      return daysUntil >= 0 && daysUntil <= 30;
    });

    res.json({
      totalEmployees: employees.length,
      employees,
      upcomingReviews: upcomingReviews.map(r => ({
        reviewId: r._id,
        employee: r.employeeId,
        month: r.month,
        dueDate: r.dueDate,
        daysUntil: daysUntilDate(r.dueDate),
      })),
      kpiPendingCount: kpiPendingEmployees.length,
      kpiPendingEmployees: kpiPendingEmployees.map(e => ({
        id: e._id,
        name: e.name,
        employeeId: e.employeeId,
        joiningDate: e.joiningDate,
      })),
      probationsEndingSoon: probationsEndingSoon.map(e => ({
        id: e._id,
        name: e.name,
        employeeId: e.employeeId,
        probationEndDate: e.probationEndDate,
        daysUntil: daysUntilDate(e.probationEndDate),
      })),
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
