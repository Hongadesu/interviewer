import {
  OUTCOMES,
  STAGES,
  WORK_MODES,
  type CreateApplicationInput,
  type MoveApplicationInput,
  type StagePlacement,
  type UpdateApplicationInput
} from '@shared/applications'
import {
  parseId,
  parseNullable,
  parseOneOf,
  parseOptional,
  parseRecord,
  parseString,
  throwInvalid
} from './parse-input'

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
    changes.workMode = parseNullable(input.workMode, (value) => parseOneOf(value, WORK_MODES))
  }
  return changes
}

export function parseMoveInput(value: unknown): MoveApplicationInput {
  const input = parseRecord(value)
  const placement = parsePlacement(input)
  if (input.cancelEventIds !== undefined && placement.stage !== 'closed') throwInvalid()

  return {
    ...placement,
    id: parseId(input.id),
    index: parseOptional(input.index, parseIndex),
    cancelEventIds: parseOptional(input.cancelEventIds, parseIds)
  }
}

function parseIds(value: unknown): number[] {
  return Array.isArray(value) ? value.map(parseId) : throwInvalid()
}

function parsePlacement(input: Record<string, unknown>): StagePlacement {
  const stage = parseOneOf(input.stage, STAGES)
  if (stage === 'closed') return { stage, outcome: parseOneOf(input.outcome, OUTCOMES) }
  if (input.outcome !== undefined && input.outcome !== null) throwInvalid()
  return { stage }
}

function parseIndex(value: unknown): number {
  if (!Number.isSafeInteger(value) || (value as number) < 0) throwInvalid()
  return value as number
}
