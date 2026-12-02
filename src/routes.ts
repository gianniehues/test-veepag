import { Router } from 'express';
import { chargeRoutes } from './modules/charges/charge.routes.js';
import { subscriptionRoutes } from './modules/subscriptions/subscription.routes.js';

export const apiRouter = Router();

apiRouter.use('/subscriptions', subscriptionRoutes);
apiRouter.use('/subscriptions/:id/charges', chargeRoutes);
