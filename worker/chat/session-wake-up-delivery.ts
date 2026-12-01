import { wakeUpText } from '../../src/ui/components/chat/wakeUpCopy'
import type { AppEnv } from '../env'
import type { ChatOperation } from './operation'
import { reopenSession } from './session-management'
import type { PendingWakeUp } from './session-wake-up-records'
import { admitWake } from './wake-admission'
import { saveWakeMessage } from './wake-message'

/** Deleted and suspended orgs keep their work until their access returns. */
export async function wakeUpOrgActive(db: D1Database, orgId: string) {
  return (
    (await db
      .prepare(
        'SELECT id FROM orgs WHERE id = ? AND deleted_at IS NULL AND suspended_at IS NULL',
      )
      .bind(orgId)
      .first()) !== null
  )
}

export async function deliverWakeUp(
  operation: ChatOperation,
  record: PendingWakeUp,
  env: AppEnv,
  generation: number,
): Promise<boolean> {
  const { sessionId, orgId, wakeUp } = record
  if (!(await wakeUpOrgActive(env.DB, orgId))) return false
  const admission = await admitWake(operation, record, env, {
    scheduled: true,
  })
  if (admission.kind === 'session-closing') return false
  if (!(await wakeUpOrgActive(env.DB, orgId))) return false
  await operation.change(async (view) => {
    await view.wakeUps.assertActive(generation)
    if (admission.kind !== 'admitted') {
      await view.wakeUps.end(record)
      if (admission.kind === 'session-unavailable') return
      await view.emit({
        type: 'session.wake-up-ended',
        sessionId,
        at: wakeUp.at,
        wakeUpId: wakeUp.id,
        outcome: { kind: 'could-not-start', reason: admission },
      })
      return
    }
    const { session } = admission
    if (session.closedAt !== null) await reopenSession(view, session)
    const { messageId, turnId } = await saveWakeMessage(
      view,
      admission,
      { text: wakeUpText(wakeUp.text), scheduledWakeUpId: wakeUp.id },
      () => crypto.randomUUID(),
    )
    await view.emit({
      type: 'session.wake-up-fired',
      sessionId,
      wakeUpId: wakeUp.id,
      messageId,
      turnId,
      text: wakeUp.text,
    })
    await view.saveSession(session)
    await view.emit({ type: 'session.updated', session })
    await view.wakeUps.fire(record, messageId)
  })
  return true
}
