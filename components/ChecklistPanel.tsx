"use client";

import { CheckSquare, Plus, Trash2 } from "lucide-react";
import { formatChecklistText } from "@/lib/brief-builder";
import type { ChecklistItem } from "@/lib/types";
import { CopyButton } from "./CopyButton";

interface ChecklistPanelProps {
  checklist: ChecklistItem[];
  onChangeChecklist: (next: ChecklistItem[]) => void;
}

export function ChecklistPanel({
  checklist,
  onChangeChecklist,
}: ChecklistPanelProps) {
  const toggleItem = (id: string) => {
    onChangeChecklist(
      checklist.map((item) =>
        item.id === id ? { ...item, checked: !item.checked } : item,
      ),
    );
  };

  const updateText = (id: string, text: string) => {
    onChangeChecklist(
      checklist.map((item) => (item.id === id ? { ...item, text } : item)),
    );
  };

  const removeItem = (id: string) => {
    onChangeChecklist(checklist.filter((item) => item.id !== id));
  };

  const addItem = () => {
    onChangeChecklist([
      ...checklist,
      {
        id: `chk-custom-${Date.now()}`,
        text: "New confirmed deliverable",
        checked: false,
      },
    ]);
  };

  const completedCount = checklist.filter((item) => item.checked).length;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-teal-700" aria-hidden="true" />
            <span>Deliverables Checklist (Explicit Only)</span>
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">
            Generated strictly from Confirmed deliverables ({completedCount} of{" "}
            {checklist.length} checked).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={addItem}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Add deliverable
          </button>
          <CopyButton
            label="Copy checklist"
            getText={() => formatChecklistText(checklist)}
          />
        </div>
      </div>

      {checklist.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-stone-50 p-5 text-sm text-slate-600">
          No explicit deliverables were confirmed in the request yet. Promote
          clarified findings to <strong>Confirmed</strong> and sync, or add a
          deliverable manually.
        </div>
      ) : (
        <ul className="space-y-2">
          {checklist.map((item, idx) => (
            <li
              key={item.id}
              className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2"
            >
              <input
                id={`chk-${item.id}`}
                type="checkbox"
                checked={item.checked}
                onChange={() => toggleItem(item.id)}
                className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600 cursor-pointer"
              />
              <label htmlFor={`chk-${item.id}`} className="sr-only">
                Mark deliverable {idx + 1} complete
              </label>
              <input
                type="text"
                aria-label={`Deliverable ${idx + 1} text`}
                value={item.text}
                onChange={(e) => updateText(item.id, e.target.value)}
                className={`flex-1 rounded-md border border-transparent bg-transparent px-2 py-1 text-sm focus:border-teal-600 focus:bg-white ${
                  item.checked ? "line-through text-slate-500" : "text-slate-900"
                }`}
              />
              <button
                type="button"
                onClick={() => removeItem(item.id)}
                aria-label={`Remove deliverable ${idx + 1}`}
                className="rounded-md p-1.5 text-slate-600 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
