import { NextResponse } from "next/server";
import {
  DEFAULT_FALLBACK_GEMINI_MODEL,
  DEFAULT_GEMINI_MODEL,
} from "@/lib/constants";
import {
  analyzeWithFallback,
  extractHttpStatus,
  GeminiTimeoutError,
  MalformedModelOutputError,
} from "@/lib/gemini";
import { processGeminiReview } from "@/lib/review-processor";
import type { ReviewErrorResponse, ReviewStreamEvent } from "@/lib/types";
import { ReviewRequestInputSchema } from "@/lib/validation";

function jsonErrorResponse(
  status: number,
  body: ReviewErrorResponse,
): NextResponse<ReviewErrorResponse> {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

export function mapReviewError(
  error: unknown,
  model: string,
): { status: number; body: ReviewErrorResponse } {
  if (error instanceof GeminiTimeoutError) {
    return {
      status: 504,
      body: {
        errorCode: "TIMEOUT",
        message:
          "Gemini is taking longer than expected. Your request has been preserved. Please retry.",
        retryable: true,
      },
    };
  }

  if (error instanceof MalformedModelOutputError) {
    return {
      status: 502,
      body: {
        errorCode: "MALFORMED_MODEL_OUTPUT",
        message:
          "Gemini returned an unexpected or incomplete structure. Your request has been preserved. Please retry.",
        retryable: true,
      },
    };
  }

  const status = extractHttpStatus(error);

  if (status === 400) {
    return {
      status: 400,
      body: {
        errorCode: "INVALID_REQUEST",
        message:
          "The analysis request could not be accepted by Gemini. Shorten or adjust the pasted text and retry.",
        retryable: false,
      },
    };
  }

  if (status === 401 || status === 403) {
    return {
      status: 502,
      body: {
        errorCode: "UPSTREAM_ERROR",
        message:
          "Gemini API rejected the configured server credentials. Check GEMINI_API_KEY in the server environment.",
        retryable: false,
      },
    };
  }

  if (status === 404) {
    return {
      status: 502,
      body: {
        errorCode: "UPSTREAM_ERROR",
        message: `Configured Gemini model ("${model}") is unavailable for this API key. Check GEMINI_MODEL.`,
        retryable: false,
      },
    };
  }

  if (status === 429) {
    return {
      status: 429,
      body: {
        errorCode: "UPSTREAM_ERROR",
        message:
          "Gemini API rate limit or quota reached. Your request has been preserved—wait a moment and retry.",
        retryable: true,
      },
    };
  }

  if (status === 503) {
    return {
      status: 503,
      body: {
        errorCode: "UPSTREAM_ERROR",
        message:
          "Gemini is temporarily experiencing high demand. Your request has been preserved. Please retry.",
        retryable: true,
      },
    };
  }

  if (status === 504) {
    return {
      status: 504,
      body: {
        errorCode: "TIMEOUT",
        message:
          "Gemini is taking longer than expected. Your request has been preserved. Please retry.",
        retryable: true,
      },
    };
  }

  return {
    status: 502,
    body: {
      errorCode: "UPSTREAM_ERROR",
      message:
        "Could not complete the Gemini review due to an upstream service error. Your request has been preserved. Please retry.",
      retryable: true,
    },
  };
}

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return jsonErrorResponse(400, {
      errorCode: "INVALID_REQUEST",
      message: "Request body must be valid JSON.",
      retryable: false,
    });
  }

  const parsedInput = ReviewRequestInputSchema.safeParse(rawBody);
  if (!parsedInput.success) {
    const firstIssue = parsedInput.error.issues[0];
    const message = firstIssue?.message || "Invalid client request input.";
    const isTooLong = message.toLowerCase().includes("exceeds");
    return jsonErrorResponse(400, {
      errorCode: isTooLong ? "INPUT_TOO_LONG" : "EMPTY_INPUT",
      message,
      retryable: false,
    });
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return jsonErrorResponse(503, {
      errorCode: "MISSING_API_KEY",
      message:
        "Server GEMINI_API_KEY is not configured. Add GEMINI_API_KEY to .env.local (local) or your host environment settings to run live Gemini reviews.",
      retryable: false,
    });
  }

  const primaryModel = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  const fallbackModel =
    process.env.GEMINI_FALLBACK_MODEL?.trim() ?? DEFAULT_FALLBACK_GEMINI_MODEL;
  const { requestText } = parsedInput.data;

  const wantsNdjsonStream = (request.headers.get("accept") || "").includes(
    "application/x-ndjson",
  );

  if (!wantsNdjsonStream) {
    try {
      const analysis = await analyzeWithFallback({
        requestText,
        apiKey,
        primaryModel,
        fallbackModel,
        parentSignal: request.signal,
      });

      const result = processGeminiReview(
        requestText,
        analysis.output,
        analysis.modelUsed,
      );
      if (analysis.fallbackNotice) {
        result.warnings.unshift(analysis.fallbackNotice);
      }

      return NextResponse.json(result, {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      });
    } catch (error) {
      const mapped = mapReviewError(error, primaryModel);
      return jsonErrorResponse(mapped.status, mapped.body);
    }
  }

  // Real streaming NDJSON response: sends immediate progress events, accumulates
  // complete Gemini JSON, validates with Zod + exact span verifier, and emits final result.
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const emit = (event: ReviewStreamEvent) => {
        if (request.signal.aborted) return;
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        } catch {
          // Stream already closed by client disconnect
        }
      };

      emit({
        type: "progress",
        stage: "validated",
        message: "Request validated. Connecting to Google Gemini...",
        model: primaryModel,
      });

      let lastProgressEmitAt = 0;

      try {
        const analysis = await analyzeWithFallback({
          requestText,
          apiKey,
          primaryModel,
          fallbackModel,
          parentSignal: request.signal,
          onAttemptStart: (model, isFallback) => {
            emit({
              type: "progress",
              stage: isFallback ? "fallback" : "connecting",
              model,
              message: isFallback
                ? `Primary model (${primaryModel}) is busy or slow; switching to fast fallback (${model})...`
                : `Analyzing request with ${model}...`,
            });
          },
          onChunk: (charsReceived, model) => {
            const now = Date.now();
            if (now - lastProgressEmitAt >= 900) {
              lastProgressEmitAt = now;
              emit({
                type: "progress",
                stage: "receiving",
                model,
                charsReceived,
                message: `Receiving structured analysis from ${model} (${charsReceived.toLocaleString()} chars)...`,
              });
            }
          },
        });

        emit({
          type: "progress",
          stage: "verifying",
          model: analysis.modelUsed,
          message: "Verifying source evidence spans and building draft brief...",
        });

        const result = processGeminiReview(
          requestText,
          analysis.output,
          analysis.modelUsed,
        );
        if (analysis.fallbackNotice) {
          result.warnings.unshift(analysis.fallbackNotice);
        }

        emit({
          type: "result",
          data: result,
        });
      } catch (error) {
        if (!request.signal.aborted) {
          const mapped = mapReviewError(error, primaryModel);
          emit({
            type: "error",
            status: mapped.status,
            error: mapped.body,
          });
        }
      } finally {
        try {
          controller.close();
        } catch {
          // Ignore already closed stream
        }
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
