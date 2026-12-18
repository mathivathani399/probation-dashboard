import express from 'express';
import { authenticate, authorize } from '../middleware/auth';
import { UserRole } from '../models/User';
import multer from 'multer';
import {
  createTemplate,
  getAllTemplates,
  getTemplateById,
  updateTemplate,
  deleteTemplate,
  importFromExcel
} from '../controllers/kpiTemplateController';

const router = express.Router();
const upload = multer({ dest: 'uploads/' });

// All routes require authentication
router.use(authenticate);

// Import template from Excel (HR only)
router.post('/import', authorize(UserRole.HR), upload.single('file'), importFromExcel);

// Create template (HR only)
router.post('/', authorize(UserRole.HR), createTemplate);

// Get all templates
router.get('/', getAllTemplates);

// Get template by ID
router.get('/:id', getTemplateById);

// Update template (HR only)
router.patch('/:id', authorize(UserRole.HR), updateTemplate);

// Delete template (HR only)
router.delete('/:id', authorize(UserRole.HR), deleteTemplate);

export default router;
