import express from 'express';
import { authenticate, authorize } from '../middleware/auth';
import { UserRole } from '../models/User';
import {
  getAllUsers,
  getUserById,
  updateUserRole,
  updateUser,
  deactivateUser
} from '../controllers/userController';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Get all users (HR only)
router.get('/', authorize(UserRole.HR), getAllUsers);

// Get user by ID
router.get('/:id', getUserById);

// Update user role (HR only)
router.patch('/:id/role', authorize(UserRole.HR), updateUserRole);

// Update user details
router.patch('/:id', updateUser);

// Deactivate user (HR only)
router.delete('/:id', authorize(UserRole.HR), deactivateUser);

export default router;
