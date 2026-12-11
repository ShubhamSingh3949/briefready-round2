import { NextResponse } from "next/server";
import { DEFAULT_GEMINI_MODEL } from "@/lib/constants";
import {
  analyzeClientRequestWithGemini,
  MalformedModelOutputError,
} from "@/lib/gemini";
import { processGeminiReview } from "@/lib/review-processor";
import type { ReviewErrorResponse } from "@/lib/types";
import { ReviewRequestInputSchema } from "@/lib/validation";

function errorResponse(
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

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return errorResponse(400, {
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
    return errorResponse(400, {
      errorCode: isTooLong ? "INPUT_TOO_LONG" : "EMPTY_INPUT",
      message,
      retryable: false,
    });
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return errorResponse(503, {
      errorCode: "MISSING_API_KEY",
      message:
        "Server GEMINI_API_KEY is not configured. Add GEMINI_API_KEY to .env.local (local) or your host environment settings to run live Gemini reviews.",
      retryable: false,
    });
  }

  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  const { requestText } = parsedInput.data;

  try {
    const geminiOutput = await analyzeClientRequestWithGemini(
      requestText,
      apiKey,
      model,
    );
    const result = processGeminiReview(requestText, geminiOutput, model);

    return NextResponse.json(result, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    if (error instanceof MalformedModelOutputError) {
      return errorResponse(502, {
        errorCode: "MALFORMED_MODEL_OUTPUT",
        message:
          "Gemini returned an unexpected or incomplete structure. Please try running the review again.",
        retryable: true,
      });
    }

    // Do not log requestText or sensitive details; extract only safe status/error name if present.
    const status =
      typeof error === "object" &&
      error !== null &&
      "status" in error &&
      typeof (error as { status?: unknown }).status === "number"
        ? (error as { status: number }).status
        : 502;

    if (status === 429) {
      return errorResponse(429, {
        errorCode: "UPSTREAM_ERROR",
        message:
          "Gemini API rate limit or quota reached. Wait a moment and retry.",
        retryable: true,
      });
    }

    if (status === 401 || status === 403) {
      return errorResponse(502, {
        errorCode: "UPSTREAM_ERROR",
        message:
          "Gemini API rejected the configured server credentials. Check GEMINI_API_KEY in the server environment.",
        retryable: false,
      });
    }

    if (status === 404) {
      return errorResponse(502, {
        errorCode: "UPSTREAM_ERROR",
        message: `Configured Gemini model ("${model}") was not found or is unavailable for this API key. Check GEMINI_MODEL.`,
        retryable: false,
      });
    }

    return errorResponse(502, {
      errorCode: "UPSTREAM_ERROR",
      message:
        "Could not complete the Gemini review due to an upstream service error. Please retry.",
      retryable: true,
    });
  }
}
