import { AppError } from './app-error'

export function parseId(value: unknown): number {
  if (!Number.isSafeInteger(value) || (value as number) < 1) throwInvalid()
  return value as number
}

export function parseIds(value: unknown): number[] {
  if (!Array.isArray(value)) throwInvalid()
  return value.map(parseId)
}

export function parseRecord(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null) throwInvalid()
  return value as Record<string, unknown>
}

export function parseString(value: unknown): string {
  return typeof value === 'string' ? value : throwInvalid()
}

export function parseOneOf<const T extends string>(value: unknown, allowed: readonly T[]): T {
  return allowed.find((candidate) => candidate === value) ?? throwInvalid()
}

export function parseOptional<T>(value: unknown, parse: (value: unknown) => T): T | undefined {
  return value === undefined ? undefined : parse(value)
}

export function parseNullable<T>(value: unknown, parse: (value: unknown) => T): T | null {
  return value === null ? null : parse(value)
}

export function throwInvalid(): never {
  throw new AppError('資料格式不正確')
}
