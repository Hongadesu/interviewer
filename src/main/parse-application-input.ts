import {
  OUTCOMES,
  STAGES,
  WORK_MODES,
  type CreateApplicationInput,
  type MoveApplicationInput,
  type StagePlacement,
  type UpdateApplicationInput
} from '@shared/applications'
import { AppError } from './app-error'

const TEXT_FIELDS = [
  'company',
  'title',
  'url',
  'location',
  'salary',
  'source',
  'description',
  'notes'
] as const

export function parseId(value: unknown): number {
  if (!Number.isSafeInteger(value) || (value as number) < 1) throwInvalid()
  return value as number
}

export function parseCreateInput(value: unknown): CreateApplicationInput {
  const input = parseRecord(value)

  return {
    ...parsePlacement(input),
    company: parseString(input.company),
    title: parseString(input.title),
    url: parseOptional(input.url, parseString),
    lastContactDate: parseOptional(input.lastContactDate, parseString)
  }
}

export function parseUpdateInput(value: unknown): UpdateApplicationInput {
  const input = parseRecord(value)
  const changes: UpdateApplicationInput = {}

  for (const field of TEXT_FIELDS) {
    if (input[field] !== undefined) changes[field] = parseString(input[field])
  }
  if (input.workMode !== undefined) {
    changes.workMode = input.workMode === null ? null : parseOneOf(input.workMode, WORK_MODES)
  }
  return changes
}

export function parseMoveInput(value: unknown): MoveApplicationInput {
  const input = parseRecord(value)

  return {
    ...parsePlacement(input),
    id: parseId(input.id),
    index: parseOptional(input.index, parseIndex)
  }
}

function parsePlacement(input: Record<string, unknown>): StagePlacement {
  const stage = parseOneOf(input.stage, STAGES)
  if (stage === 'closed') return { stage, outcome: parseOneOf(input.outcome, OUTCOMES) }
  if (input.outcome !== undefined && input.outcome !== null) throwInvalid()
  return { stage }
}

function parseRecord(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null) throwInvalid()
  return value as Record<string, unknown>
}

function parseString(value: unknown): string {
  return typeof value === 'string' ? value : throwInvalid()
}

function parseIndex(value: unknown): number {
  if (!Number.isSafeInteger(value) || (value as number) < 0) throwInvalid()
  return value as number
}

function parseOneOf<const T extends string>(value: unknown, allowed: readonly T[]): T {
  return allowed.find((candidate) => candidate === value) ?? throwInvalid()
}

function parseOptional<T>(value: unknown, parse: (value: unknown) => T): T | undefined {
  return value === undefined ? undefined : parse(value)
}

function throwInvalid(): never {
  throw new AppError('資料格式不正確')
}
