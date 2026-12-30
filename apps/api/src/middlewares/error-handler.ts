import type { ApiErrorBody } from '@stack-task/shared';
import type { NextFunction, Request, Response } from 'express';
import { MulterError } from 'multer';
import { HttpError } from '../lib/http-error';

export function notFoundHandler(_req: Request, res: Response) {
  res.status(404).json({ code: 'NOT_FOUND', message: 'Không có đường dẫn này' });
}

export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  const send = (status: number, body: ApiErrorBody) => res.status(status).json(body);
  if (error instanceof HttpError) {
    const { status, code, message, details } = error;
    return send(status, { code, message, details });
  }
  if (error instanceof MulterError) {
    const isTooLarge = error.code === 'LIMIT_FILE_SIZE';
    return send(400, {
      code: isTooLarge ? 'FILE_TOO_LARGE' : 'UPLOAD_FAILED',
      message: isTooLarge ? 'Tệp quá lớn' : 'Không tải được tệp',
    });
  }
  if (error instanceof SyntaxError && 'body' in error) {
    return send(400, { code: 'INVALID_JSON', message: 'Dữ liệu gửi lên không đọc được' });
  }
  console.error(error);
  return send(500, { code: 'INTERNAL', message: 'Có lỗi xảy ra, hãy thử lại' });
}
