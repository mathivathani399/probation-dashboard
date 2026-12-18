import express from 'express';
import { authenticate, authorize } from '../middleware/auth';
import { UserRole } from '../models/User';
import {
  createEmployee,
  getAllEmployees,
  getEmployeeById,
  updateEmployee,
  closeEmployeeProbation,
  getMyProbation,
  deleteEmployee
} from '../controllers/employeeController';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Create new employee (HR only)
router.post('/', authorize(UserRole.HR), createEmployee);

// Get all employees (HR and Managers)
router.get('/', authorize(UserRole.HR, UserRole.MANAGER), getAllEmployees);

// Get my probation details (Employee)
router.get('/my-probation', getMyProbation);

// Get employee by ID
router.get('/:id', getEmployeeById);

// Update employee details (HR only)
router.patch('/:id', authorize(UserRole.HR), updateEmployee);

// Close probation (HR only)
router.post('/:id/close-probation', authorize(UserRole.HR), closeEmployeeProbation);

// Remove employee (HR only)
router.delete('/:id', authorize(UserRole.HR), deleteEmployee);

export default router;
