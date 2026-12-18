import express from 'express';
import { authenticate, authorize } from '../middleware/auth';
import { UserRole } from '../models/User';
import {
  triggerKPISetup,
  getKPIPlanByEmployee,
  customizeKPIPlan,
  publishKPIPlan,
  updateKPIItem,
} from '../controllers/kpiPlanController';

const router = express.Router();

router.use(authenticate);

router.post('/trigger', authorize(UserRole.HR), triggerKPISetup);
router.get('/employee/:employeeId', getKPIPlanByEmployee);
router.patch('/:id/customize', authorize(UserRole.HR, UserRole.MANAGER), customizeKPIPlan);
router.post('/:id/publish', authorize(UserRole.HR, UserRole.MANAGER), publishKPIPlan);
router.patch('/:id/kpis/:kpiItemId', updateKPIItem);

export default router;
