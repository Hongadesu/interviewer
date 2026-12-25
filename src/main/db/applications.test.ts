import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { STAGES, type Stage, type StagePlacement } from '@shared/applications'

import { openDatabase, type Db } from '.'
import { createApplicationsRepository, type ApplicationsRepository } from './applications'
import { createEventsRepository, type EventsRepository } from './events'

describe('applications repository', () => {
  let db: Db
  let applications: ApplicationsRepository
  let currentTime: Date

  beforeEach(() => {
    db = openDatabase(':memory:')
    currentTime = new Date(2026, 11, 24, 9, 30)
    applications = createApplicationsRepository(db, () => currentTime)
  })
  afterEach(() => db.close())

  function add(company: string, placement: StagePlacement = { stage: 'saved' }): number {
    return applications.create({ company, title: 'Engineer', ...placement }).id
  }

  function companiesIn(stage: Stage): string[] {
    return applications
      .list()
      .filter((application) => application.stage === stage)
      .map(({ company }) => company)
  }

  function positionsIn(stage: Stage): unknown[] {
    return db
      .prepare('SELECT position FROM applications WHERE stage = ? ORDER BY position')
      .pluck()
      .all(stage)
  }

  function advanceOneDay(): void {
    currentTime = new Date(currentTime.getTime() + 24 * 60 * 60 * 1000)
  }

  describe('create', () => {
    it.each(STAGES)(
      'should record the creation when an application is created in the %s stage',
      (stage) => {
        const placement: StagePlacement =
          stage === 'closed' ? { stage, outcome: 'rejected' } : { stage }
        const created = applications.create({
          company: ' Acme ',
          title: ' Engineer ',
          ...placement
        })
        const outcome = stage === 'closed' ? 'rejected' : null

        expect(created).toMatchObject({ company: 'Acme', title: 'Engineer', stage, outcome })
        expect(created.stageChanges).toMatchObject([
          { fromStage: null, toStage: stage, outcome, changedAt: currentTime.toISOString() }
        ])
      }
    )

    it('should place the application at the top when the stage already has applications', () => {
      add('A')
      add('B')
      expect(companiesIn('saved')).toEqual(['B', 'A'])
      expect(positionsIn('saved')).toEqual([0, 1])
    })

    it('should use the last contact date as the activity and stage entry time when it is provided', () => {
      const created = applications.create({
        company: 'Acme',
        title: 'Engineer',
        stage: 'applied',
        lastContactDate: '2026-12-03'
      })
      const expected = new Date(2026, 11, 3, 12).toISOString()
      expect(created).toMatchObject({
        lastActivityAt: expected,
        stageEnteredAt: expected,
        createdAt: currentTime.toISOString()
      })
    })

    it('should use the current time when the last contact date is today', () => {
      const created = applications.create({
        company: 'Acme',
        title: 'Engineer',
        stage: 'applied',
        lastContactDate: '2026-12-24'
      })
      expect(created.lastActivityAt).toBe(currentTime.toISOString())
    })

    it.each([
      [{ company: '  ' }, '公司不可為空'],
      [{ title: '' }, '職稱不可為空'],
      [{ url: 'javascript:alert(1)' }, '連結必須以 http 或 https 開頭'],
      [{ url: 'example.com' }, '連結必須以 http 或 https 開頭'],
      [{ lastContactDate: '2026-12-25' }, '最後聯絡日期不可晚於今天'],
      [{ lastContactDate: '2026-02-30' }, '最後聯絡日期格式不正確']
    ])('should reject the application when the input contains %j', (invalid, message) => {
      expect(() =>
        applications.create({ company: 'Acme', title: 'Engineer', stage: 'applied', ...invalid })
      ).toThrow(message)
      expect(applications.list()).toEqual([])
    })
  })

  describe('update', () => {
    it('should not change omitted fields, stage, or activity time when only some fields are provided', () => {
      const id = add('Acme', { stage: 'applied' })
      applications.update(id, { url: 'https://example.com/jobs/1', notes: 'Referral' })
      const before = applications.get(id)!
      advanceOneDay()

      const after = applications.update(id, {
        description: 'Job description',
        workMode: 'remote',
        notes: undefined
      })

      expect(after).toEqual({
        ...before,
        description: 'Job description',
        workMode: 'remote',
        updatedAt: currentTime.toISOString()
      })
    })

    it('should not save changes when the company is blank', () => {
      const id = add('Acme')
      expect(() => applications.update(id, { company: ' ' })).toThrow('公司不可為空')
      expect(applications.get(id)!.company).toBe('Acme')
    })
  })

  describe('move', () => {
    it('given no target index, when an application changes stage, then it is placed at the top and recorded', () => {
      const id = add('A')
      add('B')
      add('C', { stage: 'applied' })
      advanceOneDay()

      applications.move({ id, stage: 'applied' })

      expect(companiesIn('applied')).toEqual(['A', 'C'])
      expect(positionsIn('saved')).toEqual([0])
      const moved = applications.get(id)!
      expect(moved.lastActivityAt).toBe(currentTime.toISOString())
      expect(moved.stageEnteredAt).toBe(currentTime.toISOString())
      expect(moved.stageChanges.at(-1)).toMatchObject({ fromStage: 'saved', toStage: 'applied' })
    })

    it('given a target index, when an application changes stage, then it is placed there or last if out of range', () => {
      const first = add('A')
      const second = add('B')
      add('C', { stage: 'applied' })
      add('D', { stage: 'applied' })

      applications.move({ id: first, stage: 'applied', index: 1 })
      expect(companiesIn('applied')).toEqual(['D', 'A', 'C'])

      applications.move({ id: second, stage: 'applied', index: 99 })
      expect(companiesIn('applied')).toEqual(['D', 'A', 'C', 'B'])
      expect(positionsIn('applied')).toEqual([0, 1, 2, 3])
    })

    it('should not record a stage change or activity when reordering within a stage', () => {
      const id = add('A')
      add('B')
      add('C')
      const before = applications.get(id)
      advanceOneDay()

      expect(applications.move({ id, stage: 'saved', index: 1 })).toEqual({ stageChangeId: null })

      expect(companiesIn('saved')).toEqual(['C', 'A', 'B'])
      expect(applications.get(id)).toEqual(before)
    })

    it('given a closed application, when it is reopened, then its outcome is cleared but kept in the history', () => {
      const id = add('A', { stage: 'interviewing' })

      applications.move({ id, stage: 'closed', outcome: 'ghosted' })
      expect(applications.get(id)).toMatchObject({ stage: 'closed', outcome: 'ghosted' })

      applications.move({ id, stage: 'interviewing' })
      const reopened = applications.get(id)!
      expect(reopened).toMatchObject({ stage: 'interviewing', outcome: null })
      expect(reopened.stageChanges.map(({ outcome }) => outcome)).toEqual([null, 'ghosted', null])
    })

    it('should roll back every change when a write fails midway', () => {
      const id = add('A')
      add('B')
      add('C', { stage: 'applied' })
      const before = applications.list()
      db.exec(`CREATE TRIGGER fail_stage_change BEFORE INSERT ON stage_changes
               BEGIN SELECT RAISE(ABORT, 'disk failure'); END`)

      expect(() => applications.move({ id, stage: 'applied' })).toThrow('disk failure')

      expect(applications.list()).toEqual(before)
      expect(positionsIn('saved')).toEqual([0, 1])
      expect(positionsIn('applied')).toEqual([0])
    })
  })

  describe('undoMove', () => {
    it('should restore the exact previous state when the latest move is undone', () => {
      add('A')
      const id = add('B')
      add('C')
      add('D', { stage: 'closed', outcome: 'rejected' })
      const listBefore = applications.list()
      const detailBefore = applications.get(id)
      advanceOneDay()

      const { stageChangeId } = applications.move({ id, stage: 'closed', outcome: 'withdrawn' })
      applications.undoMove(id, stageChangeId!)

      expect(applications.list()).toEqual(listBefore)
      expect(applications.get(id)).toEqual(detailBefore)
      expect(positionsIn('saved')).toEqual([0, 1, 2])
      expect(positionsIn('closed')).toEqual([0])
    })

    it('given a reopened application, when the move is undone, then its original outcome is restored', () => {
      const id = add('A', { stage: 'closed', outcome: 'rejected' })
      const { stageChangeId } = applications.move({ id, stage: 'offer' })
      applications.undoMove(id, stageChangeId!)
      expect(applications.get(id)).toMatchObject({ stage: 'closed', outcome: 'rejected' })
    })

    it('given an event added after a move, when the move is undone, then the later activity time is kept', () => {
      const id = add('A')
      advanceOneDay()
      const { stageChangeId } = applications.move({ id, stage: 'interviewing' })
      advanceOneDay()
      createEventsRepository(db, applications, () => currentTime).create({
        applicationId: id,
        type: 'follow_up',
        schedule: { isAllDay: true, startsAt: '2026-12-31', endsAt: null, timeZone: null }
      })

      applications.undoMove(id, stageChangeId!)

      expect(applications.get(id)).toMatchObject({
        stage: 'saved',
        lastActivityAt: currentTime.toISOString()
      })
    })

    it('should reject the undo when the move is not the latest or was already undone', () => {
      const id = add('A')
      const older = applications.move({ id, stage: 'applied' }).stageChangeId!
      const latest = applications.move({ id, stage: 'offer' }).stageChangeId!

      expect(() => applications.undoMove(id, older)).toThrow('這次移動已無法復原')
      applications.undoMove(id, latest)
      expect(() => applications.undoMove(id, latest)).toThrow('這次移動已無法復原')
      expect(applications.get(id)!.stage).toBe('applied')
    })
  })

  describe('move with events to cancel', () => {
    const closed = { stage: 'closed', outcome: 'withdrawn' } as const
    let events: EventsRepository
    let id: number

    beforeEach(() => {
      events = createEventsRepository(db, applications, () => currentTime)
      id = add('Acme', { stage: 'interviewing' })
    })

    function addDeadline(applicationId = id): number {
      return events.create({
        applicationId,
        type: 'deadline',
        schedule: { isAllDay: true, startsAt: '2026-12-31', endsAt: null, timeZone: null }
      }).id
    }

    function cancelledIds(): number[] {
      return events
        .list()
        .filter(({ cancelledAt }) => cancelledAt)
        .map((event) => event.id)
    }

    it('should cancel only the given events when the application is closed', () => {
      const [first, second] = [addDeadline(), addDeadline(), addDeadline()]
      applications.move({ id, ...closed, cancelEventIds: [first, second] })

      expect(applications.get(id)).toMatchObject(closed)
      expect(cancelledIds()).toEqual([first, second])
    })

    it('should keep the events cancelled when the move is undone', () => {
      const eventId = addDeadline()
      const { stageChangeId } = applications.move({ id, ...closed, cancelEventIds: [eventId] })
      applications.undoMove(id, stageChangeId!)

      expect(applications.get(id)).toMatchObject({ stage: 'interviewing', outcome: null })
      expect(cancelledIds()).toEqual([eventId])

      events.reopen(eventId)
      expect(cancelledIds()).toEqual([])
    })

    it.each<[string, () => number]>([
      ['belongs to another application', () => addDeadline(add('Globex'))],
      ['is completed', () => events.complete(addDeadline()).id],
      ['is already cancelled', () => events.cancel(addDeadline()).id],
      ['does not exist', () => 999]
    ])('given an event that %s, when closing, then nothing changes', (_, prepare) => {
      const valid = addDeadline()
      const invalid = prepare()
      const before = [applications.get(id), events.list()]

      expect(() => applications.move({ id, ...closed, cancelEventIds: [valid, invalid] })).toThrow(
        '要取消的行程已變更'
      )
      expect([applications.get(id), events.list()]).toEqual(before)
    })

    it('should reject cancelling events when the application is not being closed', () => {
      const cancelEventIds = [addDeadline()]
      expect(() => applications.move({ id, stage: 'offer', cancelEventIds })).toThrow()
      applications.move({ id, ...closed })
      expect(() => applications.move({ id, ...closed, cancelEventIds })).toThrow()
      expect(cancelledIds()).toEqual([])
    })
  })

  it('should delete the stage history and close the position gap when an application is removed', () => {
    add('A')
    const id = add('B')
    add('C')

    applications.remove(id)

    expect(applications.get(id)).toBeUndefined()
    expect(positionsIn('saved')).toEqual([0, 1])
    expect(
      db.prepare('SELECT count(*) FROM stage_changes WHERE application_id = ?').pluck().get(id)
    ).toBe(0)
  })

  it('should throw when the application does not exist', () => {
    const message = '找不到這筆應徵'
    expect(() => applications.update(1, { notes: '' })).toThrow(message)
    expect(() => applications.move({ id: 1, stage: 'applied' })).toThrow(message)
    expect(() => applications.remove(1)).toThrow(message)
  })

  it.each([
    ['closed', null],
    ['saved', 'rejected'],
    ['unknown', null],
    ['closed', 'unknown']
  ])(
    'should violate a database constraint when the stage is %s and the outcome is %s',
    (stage, outcome) => {
      const id = add('A')
      expect(() =>
        db
          .prepare('UPDATE applications SET stage = ?, outcome = ? WHERE id = ?')
          .run(stage, outcome, id)
      ).toThrow('CHECK constraint failed')
      expect(() =>
        db
          .prepare(
            `INSERT INTO stage_changes (application_id, to_stage, outcome, changed_at)
           VALUES (?, ?, ?, '2026-12-24T00:00:00.000Z')`
          )
          .run(id, stage, outcome)
      ).toThrow('CHECK constraint failed')
    }
  )
})
