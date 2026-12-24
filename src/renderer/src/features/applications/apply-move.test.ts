import { describe, expect, it } from 'vitest'
import type { ApplicationSummary, Stage } from '@shared/applications'
import { applyMove } from './apply-move'

describe('applyMove', () => {
  const now = new Date('2026-12-24T02:00:00.000Z')
  const enteredAt = '2026-12-01T00:00:00.000Z'
  const applications = [
    build(1, 'applied'),
    build(2, 'applied'),
    build(3, 'saved'),
    build(4, 'saved'),
    build(5, 'saved')
  ]

  function build(id: number, stage: Stage): ApplicationSummary {
    return {
      id,
      company: `Company ${id}`,
      title: 'Engineer',
      stage,
      outcome: null,
      stageEnteredAt: enteredAt,
      lastActivityAt: enteredAt
    }
  }

  function idsIn(list: ApplicationSummary[], stage: Stage): number[] {
    return list.filter((application) => application.stage === stage).map(({ id }) => id)
  }

  it('should place the application at the top when no index is given', () => {
    const result = applyMove(applications, { id: 4, stage: 'applied' }, now)
    expect(idsIn(result, 'applied')).toEqual([4, 1, 2])
    expect(idsIn(result, 'saved')).toEqual([3, 5])
    expect(result.find(({ id }) => id === 4)).toMatchObject({
      stageEnteredAt: now.toISOString(),
      lastActivityAt: now.toISOString()
    })
  })

  it.each([
    [1, [1, 4, 2]],
    [2, [1, 2, 4]],
    [99, [1, 2, 4]]
  ])('should respect the target position when the index is %i', (index, expected) => {
    const result = applyMove(applications, { id: 4, stage: 'applied', index }, now)
    expect(idsIn(result, 'applied')).toEqual(expected)
  })

  it('should not change timestamps when reordering within a stage', () => {
    const result = applyMove(applications, { id: 3, stage: 'saved', index: 1 }, now)
    expect(idsIn(result, 'saved')).toEqual([4, 3, 5])
    expect(result.find(({ id }) => id === 3)).toEqual(applications[2])
  })

  it('should set and clear the outcome when an application is closed and reopened', () => {
    const closed = applyMove(applications, { id: 3, stage: 'closed', outcome: 'ghosted' }, now)
    expect(closed.find(({ id }) => id === 3)!.outcome).toBe('ghosted')
    const reopened = applyMove(closed, { id: 3, stage: 'offer' }, now)
    expect(reopened.find(({ id }) => id === 3)!.outcome).toBeNull()
  })

  it('should return the same list when the application does not exist', () => {
    expect(applyMove(applications, { id: 99, stage: 'offer' }, now)).toBe(applications)
  })
})
