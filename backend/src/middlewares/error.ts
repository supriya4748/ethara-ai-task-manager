import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';

export interface CustomError extends Error {
  statusCode?: number;
  errors?: any;
  code?: string;
  meta?: any;
}

export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let errors = err.errors || undefined;

  // Handle Prisma Known Request Errors
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    switch (err.code) {
      case 'P2002': {
        statusCode = 400;
        const target = (err.meta?.target as string[])?.join(', ') || 'field';
        message = `A record with this ${target} already exists. Please choose a different value.`;
        break;
      }
      case 'P2025': {
        statusCode = 404;
        message = (err.meta?.cause as string) || 'The requested database record was not found.';
        break;
      }
      case 'P2003': {
        statusCode = 400;
        message = 'Relation check failed. A referenced database model or key could not be located.';
        break;
      }
      default: {
        statusCode = 500;
        message = `Database service error [${err.code}]: ${err.message}`;
        break;
      }
    }
  } else if (err instanceof Prisma.PrismaClientValidationError) {
    statusCode = 400;
    message = 'Data schema mismatch. Please confirm your request parameters match the required structure.';
  }

  const isProduction = process.env.NODE_ENV === 'production';

  // Securely sanitize call logs in production environments
  if (!isProduction) {
    console.error(`[Error Handler]: ${message}`, err);
  } else {
    // Minimal log output for production logs
    console.error(`[Error Handler]: [${err.code || 'HTTP'}] - ${message}`);
  }

  res.status(statusCode).json({
    status: 'error',
    statusCode,
    message,
    ...(errors && { errors }),
    ...(!isProduction && { stack: err.stack }),
  });
};
