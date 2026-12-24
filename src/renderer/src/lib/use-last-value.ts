import { useState } from 'react'

/** Keeps the last non-null value so content stays visible while its overlay animates out. */
export function useLastValue<T>(value: T | null): T | null {
  const [last, setLast] = useState(value)
  if (value !== null && value !== last) setLast(value)
  return value ?? last
}
