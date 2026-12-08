import { Router } from 'express';

import { TIMEZONE_HEADER } from '../../lib/daily-activity.js';
import { auth } from '../../middleware/auth.js';
import { requirePermission } from '../../middleware/require-permission.js';
import * as adminService from './admin.service.js';

const router = Router();

router.use(auth, requirePermission('users:manage'));

router.get('/overview', async (req, res, next) => {
    try {
        const overview = await adminService.getAdminOverview(req.get(TIMEZONE_HEADER));
        res.json(overview);
    } catch (error) {
        next(error);
    }
});

export const adminRoutes = router;
