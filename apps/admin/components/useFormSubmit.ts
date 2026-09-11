"use client";

import { startTransition } from "react";

/**
 * Submits a form to an action without React 19's automatic form reset.
 *
 * With `<form action={fn}>`, React resets every uncontrolled field to its
 * defaultValue once the action finishes — a validation error would wipe the
 * user's input and a successful save would show the stale values again.
 * Buttons with their own `formAction` (delete, reorder) keep the default path.
 */
export function useFormSubmit(action: (data: FormData) => void) {
  return (event: React.FormEvent<HTMLFormElement>) => {
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    if (submitter?.hasAttribute("formaction")) return;
    event.preventDefault();
    const data = new FormData(event.currentTarget, submitter);
    startTransition(() => action(data));
  };
}
