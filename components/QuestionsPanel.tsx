"use client";

import { MessageSquareQuote, Plus, Trash2 } from "lucide-react";
import { formatQuestionsText } from "@/lib/brief-builder";
import type { ClientQuestion, QuestionPriority } from "@/lib/types";
import { CopyButton } from "./CopyButton";
import { PriorityBadge } from "./StatusBadge";

interface QuestionsPanelProps {
  questions: ClientQuestion[];
  onChangeQuestions: (next: ClientQuestion[]) => void;
}

export function QuestionsPanel({
  questions,
  onChangeQuestions,
}: QuestionsPanelProps) {
  const updateQuestion = (id: string, patch: Partial<ClientQuestion>) => {
    onChangeQuestions(
      questions.map((q) => (q.id === id ? { ...q, ...patch } : q)),
    );
  };

  const removeQuestion = (id: string) => {
    onChangeQuestions(questions.filter((q) => q.id !== id));
  };

  const addQuestion = () => {
    onChangeQuestions([
      ...questions,
      {
        id: `question-custom-${Date.now()}`,
        priority: "medium",
        question: "",
        reason: "Added manually before sending to client.",
      },
    ]);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <MessageSquareQuote
              className="w-4 h-4 text-teal-700"
              aria-hidden="true"
            />
            <span>Prioritized Client Questions</span>
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">
            Edit wording or priority before copying to send to your client.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={addQuestion}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Add question
          </button>
          <CopyButton
            variant="primary"
            size="md"
            label="Copy all questions"
            copiedLabel="Questions copied"
            getText={() => formatQuestionsText(questions)}
          />
        </div>
      </div>

      {questions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-600">
          No open questions generated. Add a custom question if you still need
          confirmation from the client.
        </div>
      ) : (
        <ol className="space-y-3">
          {questions.map((item, idx) => (
            <li
              key={item.id}
              className="rounded-xl border border-slate-200 bg-white p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-semibold text-slate-500">
                    Q{idx + 1}
                  </span>
                  <PriorityBadge priority={item.priority} />
                </div>

                <div className="flex items-center gap-2">
                  <label className="sr-only" htmlFor={`prio-${item.id}`}>
                    Priority for question {idx + 1}
                  </label>
                  <select
                    id={`prio-${item.id}`}
                    value={item.priority}
                    onChange={(e) =>
                      updateQuestion(item.id, {
                        priority: e.target.value as QuestionPriority,
                      })
                    }
                    className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-800"
                  >
                    <option value="high">High priority</option>
                    <option value="medium">Medium priority</option>
                    <option value="low">Low priority</option>
                  </select>

                  <CopyButton
                    label="Copy"
                    getText={() => item.question}
                    variant="ghost"
                  />

                  <button
                    type="button"
                    onClick={() => removeQuestion(item.id)}
                    aria-label={`Remove question ${idx + 1}`}
                    className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <div>
                  <label
                    htmlFor={`q-text-${item.id}`}
                    className="block text-xs font-medium text-slate-500 mb-1"
                  >
                    Question to client
                  </label>
                  <textarea
                    id={`q-text-${item.id}`}
                    rows={2}
                    value={item.question}
                    onChange={(e) =>
                      updateQuestion(item.id, { question: e.target.value })
                    }
                    placeholder="Write a clear question for the client..."
                    className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-1.5 text-sm font-medium text-slate-900 focus:bg-white focus:border-teal-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor={`q-reason-${item.id}`}
                    className="block text-xs font-medium text-slate-500 mb-1"
                  >
                    Why this matters
                  </label>
                  <input
                    id={`q-reason-${item.id}`}
                    type="text"
                    value={item.reason}
                    onChange={(e) =>
                      updateQuestion(item.id, { reason: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-1.5 text-xs text-slate-700 focus:bg-white focus:border-teal-600"
                  />
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
