import cron from 'node-cron';
import Employee, { ProbationStatus } from '../models/Employee';
import Review, { ReviewStatus } from '../models/Review';
import { NotificationType } from '../models/Notification';
import { createNotification } from './notificationService';
import { isReviewOverdue, daysUntilDate } from '../utils/dateUtils';

export const startCronJobs = () => {
  // Run every day at 9 AM
  cron.schedule('0 9 * * *', async () => {
    console.log('Running daily notification check...');
    await checkReviewReminders();
    await checkProbationEndReminders();
    await checkKPISetupReminders();
  });

  console.log('Cron jobs scheduled');
};

const checkReviewReminders = async () => {
  try {
    const pendingReviews = await Review.find({ 
      status: ReviewStatus.PENDING 
    }).populate('employeeId');

    for (const review of pendingReviews) {
      const daysUntil = daysUntilDate(review.dueDate);
      
      // 7 days before
      if (daysUntil === 7) {
        await createNotification({
          recipient: review.hrParticipant,
          type: NotificationType.REVIEW_APPROACHING,
          title: 'Review Approaching',
          message: `Month ${review.month} review due in 7 days for ${(review.employeeId as any).name}`,
          relatedReview: review._id,
          relatedEmployee: review.employeeId as any,
          sendEmailNow: true,
        });
      }
      
      // 1 day before
      if (daysUntil === 1) {
        await createNotification({
          recipient: review.managerParticipant,
          type: NotificationType.REVIEW_APPROACHING,
          title: 'Review Due Tomorrow',
          message: `Month ${review.month} review due tomorrow for ${(review.employeeId as any).name}`,
          relatedReview: review._id,
          relatedEmployee: review.employeeId as any,
          sendEmailNow: true,
        });
      }
      
      // Overdue
      if (isReviewOverdue(review.dueDate) && review.status === ReviewStatus.PENDING) {
        review.status = ReviewStatus.OVERDUE;
        await review.save();
        
        await createNotification({
          recipient: review.hrParticipant,
          type: NotificationType.REVIEW_OVERDUE,
          title: 'Review Overdue',
          message: `Month ${review.month} review is overdue for ${(review.employeeId as any).name}`,
          relatedReview: review._id,
          relatedEmployee: review.employeeId as any,
          sendEmailNow: true,
        });
      }
    }
  } catch (error) {
    console.error('Error checking review reminders:', error);
  }
};

const checkProbationEndReminders = async () => {
  try {
    const activeEmployees = await Employee.find({
      probationStatus: ProbationStatus.ACTIVE,
      isActive: true,
    }).populate('reportingManager hrOwner');

    for (const employee of activeEmployees) {
      const daysUntil = daysUntilDate(employee.probationEndDate);
      
      if (daysUntil === 7 && !employee.finalDecision) {
        await createNotification({
          recipient: employee.hrOwner,
          type: NotificationType.PROBATION_END_APPROACHING,
          title: 'Probation Ending Soon',
          message: `Probation ends in 7 days for ${employee.name}. Decision pending.`,
          relatedEmployee: employee._id,
          sendEmailNow: true,
        });
        
        await createNotification({
          recipient: employee.reportingManager,
          type: NotificationType.PROBATION_END_APPROACHING,
          title: 'Probation Ending Soon',
          message: `Please submit recommendation for ${employee.name}. Probation ends in 7 days.`,
          relatedEmployee: employee._id,
          sendEmailNow: true,
        });
      }
    }
  } catch (error) {
    console.error('Error checking probation end reminders:', error);
  }
};

const checkKPISetupReminders = async () => {
  try {
    const employeesWithoutKPI = await Employee.find({
      kpiSetupStatus: 'PENDING',
      isActive: true,
    }).populate('reportingManager hrOwner');

    for (const employee of employeesWithoutKPI) {
      const daysSinceJoining = Math.floor(
        (Date.now() - employee.joiningDate.getTime()) / (1000 * 60 * 60 * 24)
      );
      
      // Remind after 3 days and 5 days
      if (daysSinceJoining === 3 || daysSinceJoining === 5) {
        await createNotification({
          recipient: employee.reportingManager,
          type: NotificationType.KPI_PLAN_NOT_PUBLISHED,
          title: 'KPI Setup Pending',
          message: `Please set up KPIs for ${employee.name}`,
          relatedEmployee: employee._id,
          sendEmailNow: true,
        });
      }
      
      if (daysSinceJoining === 5) {
        await createNotification({
          recipient: employee.hrOwner,
          type: NotificationType.KPI_PLAN_NOT_PUBLISHED,
          title: 'KPI Setup Pending',
          message: `KPI setup still pending for ${employee.name} after 5 days`,
          relatedEmployee: employee._id,
          sendEmailNow: true,
        });
      }
    }
  } catch (error) {
    console.error('Error checking KPI setup reminders:', error);
  }
};
