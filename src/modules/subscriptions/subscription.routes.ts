import { Router } from 'express';
import { validate } from '../../shared/middlewares/validate.js';
import * as subscriptionController from './subscription.controller.js';
import { listSubscriptionsQuerySchema, subscriptionIdParamsSchema } from './subscription.schemas.js';

export const subscriptionRoutes = Router();

subscriptionRoutes.get('/', validate({ query: listSubscriptionsQuerySchema }), subscriptionController.list);
subscriptionRoutes.get('/:id', validate({ params: subscriptionIdParamsSchema }), subscriptionController.getById);
