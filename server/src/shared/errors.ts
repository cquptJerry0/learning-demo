import { Prisma } from "@prisma/client";
import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";

export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export function errorHandler(
  error: unknown,
  _request: Request,
  response: Response,
  _next: NextFunction,
) {
  if (error instanceof AppError) {
    response.status(error.statusCode).json({
      code: error.code,
      message: error.message,
    });
    return;
  }

  if (error instanceof ZodError) {
    response.status(400).json({
      code: "VALIDATION_ERROR",
      message: "请求参数不合法",
      issues: error.flatten(),
    });
    return;
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2003") {
      response.status(409).json({
        code: "RELATION_CONFLICT",
        message: "当前数据仍被关联使用，暂时不能删除",
      });
      return;
    }

    if (error.code === "P2025") {
      response.status(404).json({
        code: "NOT_FOUND",
        message: "目标记录不存在",
      });
      return;
    }
  }

  console.error(error);

  response.status(500).json({
    code: "INTERNAL_SERVER_ERROR",
    message: "服务器内部错误",
  });
}
