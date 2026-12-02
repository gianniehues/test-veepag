import { Router } from 'express';
import { validate } from '../../shared/middlewares/validate.js';
import { subscriptionIdParamsSchema } from '../subscriptions/subscription.schemas.js';
import * as chargeController from './charge.controller.js';
import { requestChargeBodySchema, requestChargeHeadersSchema } from './charge.schemas.js';

// Montado em /subscriptions/:id/charges; mergeParams expõe o :id da rota pai.
export const chargeRoutes = Router({ mergeParams: true });

chargeRoutes.post(
  '/',
  validate({
    params: subscriptionIdParamsSchema,
    headers: requestChargeHeadersSchema,
    body: requestChargeBodySchema,
  }),
  chargeController.requestCharge,
);
