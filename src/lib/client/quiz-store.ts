import { useSyncExternalStore } from "react";
import { QUIZ } from "@/config/quiz";
import type { QuestionId } from "@/lib/types";
import { DRAFT_KEY, FINISHED_KEY, parseDraft, parseFinished, type Draft, type Finished } from "./draft";

/** Quiz progress in localStorage. If storage is blocked, it lives in memory until the tab closes. */

let current: Draft | null = null;
const listeners = new Set<() => void>();

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, value: unknown) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage is full or blocked. The in-memory copy still works.
  }
}

const fresh = (answers: Draft["answers"] = {}): Draft => ({ v: 1, attempt_id: crypto.randomUUID(), answers, at: QUIZ[0].id, reached: [] });

function snapshot(): Draft {
  current ??= parseDraft(read(DRAFT_KEY)) ?? fresh();
  return current;
}
const emit = () => listeners.forEach((listener) => listener());

function onStorage(event: StorageEvent) {
  if (event.key !== null && event.key !== DRAFT_KEY) return;
  current = null;
  emit();
}
function subscribe(listener: () => void) {
  if (listeners.size === 0) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

/** Null on the server and during hydration, because progress only exists in the browser. */
export const useDraft = (): Draft | null => useSyncExternalStore<Draft | null>(subscribe, snapshot, () => null);

export function updateDraft(change: (draft: Draft) => Partial<Draft>) {
  current = { ...snapshot(), ...change(snapshot()) };
  write(DRAFT_KEY, current);
  emit();
}

/** Saves the position and says whether this is news: the attempt's first question, or one it hadn't reached. */
export function arriveAt(id: QuestionId): { first: boolean; reached: boolean } {
  const { at, reached } = snapshot();
  const isNew = !reached.includes(id);
  if (isNew || at !== id) updateDraft(() => ({ at: id, reached: isNew ? [...reached, id] : reached }));
  return { first: reached.length === 0, reached: isNew };
}

export function startOver() {
  current = fresh();
  write(DRAFT_KEY, null);
  emit();
}

/** Swaps the draft for a finished record. Doesn't notify, so the quiz screen stays put while results load. */
export function finishDraft(responseId: string) {
  const { attempt_id, answers } = snapshot();
  write(FINISHED_KEY, { v: 1, response_id: responseId, attempt_id, answers } satisfies Finished);
  write(DRAFT_KEY, null);
  current = null;
}

export const readFinished = (responseId: string): Finished | null => {
  const finished = parseFinished(read(FINISHED_KEY));
  return finished?.response_id === responseId ? finished : null;
};

/** Puts a finished result's answers back in the quiz as a new attempt. False if this browser doesn't have them. */
export function reopenAnswers(responseId: string): boolean {
  const finished = readFinished(responseId);
  if (!finished) return false;
  current = fresh(finished.answers);
  write(DRAFT_KEY, current);
  emit();
  return true;
}

export function forgetFinished() {
  write(FINISHED_KEY, null);
}
