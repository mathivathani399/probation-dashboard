import express from 'express';
import { authenticate, authorize } from '../middleware/auth';
import { UserRole } from '../models/User';
import { getHRDashboard, getManagerDashboard } from '../controllers/dashboardController';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// HR Dashboard
router.get('/hr', authorize(UserRole.HR), getHRDashboard);

// Manager Dashboard
router.get('/manager', authorize(UserRole.MANAGER, UserRole.HR), getManagerDashboard);

export default router;
