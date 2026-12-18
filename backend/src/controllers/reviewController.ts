import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import Review, { ReviewStatus } from '../models/Review';
import { UserRole } from '../models/User';

export const getReviewById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const review = await Review.findById(id)
      .populate('employeeId')
      .populate('hrParticipant managerParticipant employeeParticipant', 'name email');

    if (!review) {
      res.status(404).json({ error: 'Review not found' });
      return;
    }

    // Authorization check
    const isHR = req.user.role === UserRole.HR;
    const isManager = req.user._id.toString() === review.managerParticipant._id.toString();
    const isEmployee = req.user._id.toString() === review.employeeParticipant._id.toString();

    if (!isHR && !isManager && !isEmployee) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    res.json(review);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const updateReview = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { employeeSelfUpdate, managerAssessment, hrNotes, kpiOutcomes, overallStatus, actionItems } = req.body;

    const review = await Review.findById(id);
    if (!review) {
      res.status(404).json({ error: 'Review not found' });
      return;
    }

    // Authorization and field restrictions
    if (req.user.role === UserRole.EMPLOYEE) {
      review.employeeSelfUpdate = employeeSelfUpdate;
    } else if (req.user.role === UserRole.MANAGER || req.user._id.toString() === review.managerParticipant.toString()) {
      if (managerAssessment !== undefined) review.managerAssessment = managerAssessment;
      if (kpiOutcomes) review.kpiOutcomes = kpiOutcomes;
      if (overallStatus) review.overallStatus = overallStatus;
    } else if (req.user.role === UserRole.HR) {
      if (hrNotes !== undefined) review.hrNotes = hrNotes;
      if (managerAssessment !== undefined) review.managerAssessment = managerAssessment;
      if (employeeSelfUpdate !== undefined) review.employeeSelfUpdate = employeeSelfUpdate;
      if (kpiOutcomes) review.kpiOutcomes = kpiOutcomes;
      if (overallStatus) review.overallStatus = overallStatus;
      if (actionItems) review.actionItems = actionItems;
    }

    await review.save();
    res.json(review);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const completeReview = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (req.user.role !== UserRole.HR) {
      res.status(403).json({ error: 'Only HR can complete reviews' });
      return;
    }

    const { id } = req.params;
    const { actualDate } = req.body;

    const review = await Review.findById(id);
    if (!review) {
      res.status(404).json({ error: 'Review not found' });
      return;
    }

    review.status = ReviewStatus.COMPLETED;
    review.completedBy = req.user._id;
    review.completedAt = new Date();
    review.actualDate = actualDate ? new Date(actualDate) : new Date();

    await review.save();
    res.json(review);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const acknowledgeReview = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const review = await Review.findById(id);
    if (!review) {
      res.status(404).json({ error: 'Review not found' });
      return;
    }

    if (req.user._id.toString() !== review.employeeParticipant.toString()) {
      res.status(403).json({ error: 'Only the employee can acknowledge their review' });
      return;
    }

    review.employeeAcknowledged = true;
    review.acknowledgementDate = new Date();
    await review.save();

    res.json(review);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const reopenReview = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (req.user.role !== UserRole.HR) {
      res.status(403).json({ error: 'Only HR can reopen reviews' });
      return;
    }

    const { id } = req.params;
    const { reason } = req.body;

    if (!reason) {
      res.status(400).json({ error: 'Reason is required to reopen review' });
      return;
    }

    const review = await Review.findById(id);
    if (!review) {
      res.status(404).json({ error: 'Review not found' });
      return;
    }

    // Store original version
    review.originalVersion = review.toObject();
    review.reopened = true;
    review.reopenReason = reason;
    review.reopenedBy = req.user._id;
    review.reopenedAt = new Date();
    review.status = ReviewStatus.PENDING;

    await review.save();
    res.json(review);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
