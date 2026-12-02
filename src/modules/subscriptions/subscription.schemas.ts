import { z } from 'zod';
import { SubscriptionStatus } from '../../generated/prisma/enums.js';
import { paginationQuerySchema } from '../../shared/http/pagination.js';

export const subscriptionIdParamsSchema = z.object({
  id: z.uuid(),
});

export const listSubscriptionsQuerySchema = paginationQuerySchema.extend({
  status: z.enum(SubscriptionStatus).optional(),
});

export type SubscriptionIdParams = z.infer<typeof subscriptionIdParamsSchema>;
export type ListSubscriptionsQuery = z.infer<typeof listSubscriptionsQuerySchema>;
