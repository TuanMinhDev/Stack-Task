import { z } from 'zod';
import { requiredText } from '../../lib/fields';

export const searchSchema = z.object({ q: requiredText('Từ khóa', 100) });
