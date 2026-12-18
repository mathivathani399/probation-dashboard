import express from 'express';
import { googleLogin, devLogin, devSeed, getProfile } from '../controllers/authController';
import { authenticate } from '../middleware/auth';

const router = express.Router();

router.post('/google', googleLogin);
router.post('/dev-login', devLogin);
router.post('/dev-seed', devSeed);
router.get('/profile', authenticate, getProfile);

export default router;
