import express from 'express';
import { authenticate } from '../middleware/auth';
import {
  getReviewById,
  updateReview,
  completeReview,
  acknowledgeReview,
  reopenReview
} from '../controllers/reviewController';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Get review by ID
router.get('/:id', getReviewById);

// Update review content
router.patch('/:id', updateReview);

// Complete review (HR)
router.post('/:id/complete', completeReview);

// Acknowledge review (Employee)
router.post('/:id/acknowledge', acknowledgeReview);

// Reopen review (HR)
router.post('/:id/reopen', reopenReview);

export default router;
