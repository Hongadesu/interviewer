export const MAIN_ID = 'main'

/** Gives focus a sensible place after navigating away from the used control. */
export function focusMain(): void {
  document.getElementById(MAIN_ID)?.focus()
}
