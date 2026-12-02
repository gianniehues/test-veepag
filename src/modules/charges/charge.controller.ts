import type { Request, Response } from 'express';
import { HttpStatus } from '../../shared/http/http-status.js';
import type { SubscriptionIdParams } from '../subscriptions/subscription.schemas.js';
import type { RequestChargeBody } from './charge.schemas.js';
import * as chargeService from './charge.service.js';

export async function requestCharge(req: Request, res: Response) {
  const { id } = req.params as SubscriptionIdParams;
  const { cycle, simulate } = req.body as RequestChargeBody;

  const { charge, replayed } = await chargeService.requestCharge({
    subscriptionId: id,
    idempotencyKey: req.get('idempotency-key')!.trim(),
    cycle,
    simulate,
  });

  // 201 para cobrança nova; 200 quando é a repetição de uma Idempotency-Key já processada.
  res.setHeader('Idempotent-Replayed', String(replayed));
  res.status(replayed ? HttpStatus.OK : HttpStatus.CREATED).json({ data: charge });
}
