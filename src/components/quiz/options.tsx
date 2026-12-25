import { useRef } from "react";
import type { QuizQuestion } from "@/config/quiz";

type Props = {
  question: QuizQuestion;
  picked: string[];
  /** Saves without moving on. */
  onPick: (value: string | string[]) => void;
  /** Single choice only: saves and moves on. */
  onChoose: (value: string) => void;
};

/** Remount per question (the parent keys on the question id), so the click guards start clean. */
export function Options({ question, picked, onPick, onChoose }: Props) {
  const multi = question.kind === "multi";
  const full = multi && picked.length === question.max;
  // Browsers fire a click when arrow keys move through a radio group. Those must not move the quiz on.
  const arrowDown = useRef(false);
  // The second click of a double click on the last question lands here. It isn't an answer to this one.
  const clickedHere = useRef(false);

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>, value: string) {
    arrowDown.current = event.key.startsWith("Arrow");
    if (multi || event.repeat || (event.key !== "Enter" && event.key !== " ")) return;
    event.preventDefault();
    onChoose(value);
  }

  function onLabelClick(event: React.MouseEvent) {
    if (event.detail >= 2 && !clickedHere.current) event.preventDefault();
    else clickedHere.current = true;
  }

  return (
    <fieldset aria-describedby={question.help ? "question-help" : undefined} className="mt-6">
      <legend className="sr-only">{question.title}</legend>
      <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line">
        {question.options?.map(({ value, label, hint }) => {
          const checked = picked.includes(value);
          const disabled = full && !checked;
          return (
            <label
              key={value}
              onClickCapture={onLabelClick}
              className={`flex min-h-13 items-center gap-3.5 px-4 py-2.5 has-focus-visible:outline-3 has-focus-visible:-outline-offset-3 has-focus-visible:outline-accent ${
                checked ? "bg-tint" : disabled ? "text-ink-2" : "hover:bg-surface"
              }`}
            >
              <input
                type={multi ? "checkbox" : "radio"}
                name={question.id}
                value={value}
                checked={checked}
                disabled={disabled}
                onChange={(event) => {
                  if (event.nativeEvent.defaultPrevented) return;
                  onPick(multi ? (checked ? picked.filter((p) => p !== value) : [...picked, value]) : value);
                }}
                onKeyDown={(event) => onKeyDown(event, value)}
                onKeyUp={() => (arrowDown.current = false)}
                onClick={(event) => {
                  if (!multi && !arrowDown.current && !event.nativeEvent.defaultPrevented) onChoose(value);
                }}
                className="size-5 flex-none accent-accent focus-visible:outline-none"
              />
              <span className="min-w-0">
                <span className={`block ${checked ? "font-semibold" : "font-medium"}`}>{label}</span>
                {hint && <span className="block text-[0.9375rem] text-ink-2">{hint}</span>}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
