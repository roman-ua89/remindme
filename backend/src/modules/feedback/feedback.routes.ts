import { Router } from 'express';

import {
    adminFeedbackListQuerySchema,
    createFeedbackSchema,
    feedbackIdParamsSchema,
    replyToFeedbackSchema,
    setFeedbackReadSchema,
    type AdminFeedbackListQuery,
    type CreateFeedbackInput,
    type FeedbackIdParams,
    type ReplyToFeedbackInput,
    type SetFeedbackReadInput,
} from '@remindme/contracts/feedback';

import { clientIpKey, createRateLimiter } from '../../lib/rate-limit.js';
import { auth, optionalAuth } from '../../middleware/auth.js';
import { requirePermission } from '../../middleware/require-permission.js';
import { validate } from '../../middleware/validate.js';
import * as feedbackService from './feedback.service.js';

const HOUR = 60 * 60_000;

/** Guests can send too, so messages are capped per IP: 5 an hour. Runs before `optionalAuth`, so a blocked request costs no session lookup. */
const submitLimiter = createRateLimiter({
    name: 'feedback-ip',
    windowMs: HOUR,
    limit: 5,
    keyGenerator: (req) => clientIpKey(req),
});

const router = Router();

router.post('/', submitLimiter, optionalAuth, validate({ body: createFeedbackSchema }), async (req, res, next) => {
    try {
        const created = await feedbackService.createFeedback(req.user, req.body as CreateFeedbackInput);
        res.status(201).json(created);
    } catch (error) {
        next(error);
    }
});

export const feedbackRoutes = router;

/** Mounted at /admin/feedback ahead of the /admin router, so this router's `auth` is the only one that runs. */
const adminRouter = Router();

adminRouter.use(auth, requirePermission('users:manage'));

adminRouter.get('/', validate({ query: adminFeedbackListQuerySchema }), async (req, res, next) => {
    try {
        const list = await feedbackService.listFeedback(req.query as unknown as AdminFeedbackListQuery);
        res.json(list);
    } catch (error) {
        next(error);
    }
});

adminRouter.get('/:id', validate({ params: feedbackIdParamsSchema }), async (req, res, next) => {
    try {
        const { id } = req.params as FeedbackIdParams;
        const feedback = await feedbackService.getFeedback(id);
        res.json(feedback);
    } catch (error) {
        next(error);
    }
});

adminRouter.patch(
    '/:id/read',
    validate({ params: feedbackIdParamsSchema, body: setFeedbackReadSchema }),
    async (req, res, next) => {
        try {
            const { id } = req.params as FeedbackIdParams;
            const { read } = req.body as SetFeedbackReadInput;
            const feedback = await feedbackService.setFeedbackRead(id, read);
            res.json(feedback);
        } catch (error) {
            next(error);
        }
    },
);

adminRouter.post(
    '/:id/reply',
    validate({ params: feedbackIdParamsSchema, body: replyToFeedbackSchema }),
    async (req, res, next) => {
        try {
            const { id } = req.params as FeedbackIdParams;
            const feedback = await feedbackService.replyToFeedback(id, req.user!.id, req.body as ReplyToFeedbackInput);
            res.json(feedback);
        } catch (error) {
            next(error);
        }
    },
);

export const adminFeedbackRoutes = adminRouter;
