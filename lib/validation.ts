import { z } from "zod";
import { MAX_REQUEST_CHARS } from "./constants";

export const FindingStatusSchema = z.enum(["confirmed", "unclear", "missing"]);

export const FindingCategorySchema = z.enum([
  "deliverable",
  "feature",
  "date",
  "constraint",
  "budget",
  "responsibility",
  "other",
]);

export const QuestionPrioritySchema = z.enum(["high", "medium", "low"]);

export const ReviewRequestInputSchema = z.object({
  requestText: z
    .string({ error: "requestText must be a string." })
    .transform((val) => val.replace(/\r\n/g, "\n"))
    .refine((val) => val.trim().length > 0, {
      message: "Please paste a client request before running a review.",
    })
    .refine((val) => val.length <= MAX_REQUEST_CHARS, {
      message: `Client request exceeds the ${MAX_REQUEST_CHARS.toLocaleString()} character limit.`,
    }),
});

export const GeminiFindingSchema = z.object({
  category: FindingCategorySchema,
  status: FindingStatusSchema,
  title: z.string().trim().min(1).max(200),
  detail: z.string().trim().min(1).max(1000),
  quote: z.string().max(1500).optional().default(""),
  quotes: z.array(z.string().max(1500)).max(5).optional().default([]),
  vaguePhrase: z.string().max(250).optional().default(""),
  clarificationNeeded: z.string().max(600).optional().default(""),
});

export const GeminiQuestionSchema = z.object({
  priority: QuestionPrioritySchema,
  question: z.string().trim().min(1).max(600),
  reason: z.string().trim().min(1).max(600),
});

export const GeminiReviewOutputSchema = z.object({
  confirmedSummary: z.string().max(1200).optional().default(""),
  findings: z.array(GeminiFindingSchema).min(1).max(40),
  questions: z.array(GeminiQuestionSchema).max(20),
});

export type GeminiFinding = z.infer<typeof GeminiFindingSchema>;
export type GeminiQuestion = z.infer<typeof GeminiQuestionSchema>;
export type GeminiReviewOutput = z.infer<typeof GeminiReviewOutputSchema>;
