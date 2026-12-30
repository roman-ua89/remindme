import { Router } from 'express';

import { createFirstEntitySchema, entityByIdParamsSchema, type EntityByIdParams } from '@remindme/contracts/entities';

import { auth } from '../../middleware/auth.js';
import { requirePermission } from '../../middleware/require-permission.js';
import { validate } from '../../middleware/validate.js';
import * as entitiesService from './entities.service.js';

const router = Router();

router.use(auth, requirePermission('content:manage_own'));

// Declared before /:entityId so "first" is not read as a card id.
router.get('/first', async (req, res, next) => {
    try {
        const target = await entitiesService.getFirstEntityTarget(req.user!);
        res.json(target);
    } catch (error) {
        next(error);
    }
});

router.post('/first', validate({ body: createFirstEntitySchema }), async (req, res, next) => {
    try {
        const entity = await entitiesService.createFirstEntity(req.user!, req.body);
        res.status(201).json(entity);
    } catch (error) {
        next(error);
    }
});

router.get('/:entityId', validate({ params: entityByIdParamsSchema }), async (req, res, next) => {
    try {
        const { entityId } = req.params as EntityByIdParams;
        const entity = await entitiesService.getEntityById(req.user!, entityId);
        res.json(entity);
    } catch (error) {
        next(error);
    }
});

export const entitiesFlatRoutes = router;
