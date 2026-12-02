import type { Request, Response } from 'express';
import { HttpStatus } from '../../shared/http/http-status.js';
import type { ListSubscriptionsQuery, SubscriptionIdParams } from './subscription.schemas.js';
import * as subscriptionService from './subscription.service.js';

// Os casts são seguros: o middleware `validate` já substituiu params e query pelos valores validados.

export async function list(req: Request, res: Response) {
  const result = await subscriptionService.listSubscriptions(req.query as unknown as ListSubscriptionsQuery);
  res.status(HttpStatus.OK).json(result);
}

export async function getById(req: Request, res: Response) {
  const { id } = req.params as SubscriptionIdParams;
  const subscription = await subscriptionService.getSubscription(id);
  res.status(HttpStatus.OK).json({ data: subscription });
}
