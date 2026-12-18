import express from 'express';
import { authenticate } from '../middleware/auth';
import {
  getMyNotifications,
  markNotificationAsRead,
  markAllAsRead
} from '../controllers/notificationController';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Get my notifications
router.get('/my', getMyNotifications);

// Mark notification as read
router.patch('/:id/read', markNotificationAsRead);

// Mark all as read
router.post('/mark-all-read', markAllAsRead);

export default router;
