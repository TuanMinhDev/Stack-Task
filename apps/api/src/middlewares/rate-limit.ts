import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env';

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.NODE_ENV === 'test',
  message: { code: 'TOO_MANY_ATTEMPTS', message: 'Thử quá nhiều lần, hãy đợi 15 phút' },
});
