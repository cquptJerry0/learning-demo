import { TRPCError, initTRPC } from "@trpc/server";
import type { PrismaClient } from "@prisma/client";

import {
  harnessStartRunSchema,
  runSummaryInputSchema,
} from "../contracts/schemas.js";
import { AppError } from "../shared/errors.js";
import { getRunSummary, startRun } from "../services/harnessService.js";

interface TrpcContext {
  prisma: PrismaClient;
}

const t = initTRPC.context<TrpcContext>().create();

function toTrpcError(error: unknown) {
  if (error instanceof AppError) {
    const code =
      error.statusCode === 404
        ? "NOT_FOUND"
        : error.statusCode === 400
          ? "BAD_REQUEST"
          : error.statusCode === 409
            ? "CONFLICT"
            : "INTERNAL_SERVER_ERROR";

    return new TRPCError({
      code,
      message: error.message,
      cause: error,
    });
  }

  return new TRPCError({
    code: "INTERNAL_SERVER_ERROR",
    message: "tRPC 请求失败",
    cause: error,
  });
}

export const appRouter = t.router({
  harness: t.router({
    startRun: t.procedure
      .input(harnessStartRunSchema)
      .mutation(async ({ ctx, input }) => {
        try {
          return await startRun(ctx.prisma, input);
        } catch (error) {
          throw toTrpcError(error);
        }
      }),
    getRunSummary: t.procedure
      .input(runSummaryInputSchema)
      .query(async ({ ctx, input }) => {
        try {
          return await getRunSummary(ctx.prisma, input.runId);
        } catch (error) {
          throw toTrpcError(error);
        }
      }),
  }),
});

export type AppRouter = typeof appRouter;
