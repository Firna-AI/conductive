import type { WakeUp } from '../../src/shared/generated/WakeUp'
import type { ChatData } from './types'
import {
  LIFECYCLE_FENCE_KEY,
  type ReceiverFence,
} from '../members/receiver-fence'
import { cleanupBusy } from '../members/cleanup-lease'

const root = 'chat:session-wake-up:'
const recordPrefix = `${root}record:`
const recordKey = (id: string) => `${recordPrefix}${encodeURIComponent(id)}`
const messageKey = (id: string) => `${root}message:${encodeURIComponent(id)}`
const messageIndexKey = `${root}message-index`
const repeatKey = (hash: string) => `${root}repeat:${hash}`
const duePrefix = `${root}due:`
const resumePrefix = `${root}resume:`
const sessionPrefix = (id: string) =>
  `${root}session:${encodeURIComponent(id)}:`

export const SESSION_WAKE_UP_ALARM = 'alarm:session-wake-ups'

function timeKey(at: number): string {
  return String(BigInt(at) + BigInt(Number.MAX_SAFE_INTEGER)).padStart(17, '0')
}

type Due = { id: string; at: number }

export type PendingWakeUp = {
  stage: 'pending'
  orgId: string
  sessionId: string
  senderUserId: string
  setterTurnId?: string
  repeat: string
  wakeUp: WakeUp
}

type FiredWakeUp = {
  stage: 'fired'
  sessionId: string
  delivery?: WakeUpResume
  answered?: boolean
}
export type FiredWakeUpDelivery = FiredWakeUp & { delivery: WakeUpResume }
type SettledWakeUp = FiredWakeUp | { stage: 'ended'; sessionId: string }
type WakeUpRecord = PendingWakeUp | SettledWakeUp

export interface WakeUpResume {
  id: string
  orgId: string
  sessionId: string
  senderUserId: string
  messageId: string
  at?: number
}

export class SessionWakeUpRecords {
  private readonly data: ChatData

  constructor(data: ChatData) {
    this.data = data
  }

  async assertActive(generation?: number): Promise<void> {
    const fence = await this.data.get<ReceiverFence>(LIFECYCLE_FENCE_KEY)
    if (
      (fence && fence.mode !== 'active') ||
      (generation !== undefined && (fence?.generation ?? 0) !== generation)
    )
      throw cleanupBusy()
  }

  record(id: string): Promise<WakeUpRecord | undefined> {
    return this.data.get(recordKey(id))
  }

  async repeated(hash: string): Promise<PendingWakeUp | undefined> {
    const id = await this.data.get<string>(repeatKey(hash))
    const record = id === undefined ? undefined : await this.record(id)
    return record?.stage === 'pending' ? record : undefined
  }

  async save(record: PendingWakeUp): Promise<void> {
    const { id, at } = record.wakeUp
    const suffix = `${timeKey(at)}:${id}`
    await this.data.put(recordKey(id), record)
    await this.data.put(repeatKey(record.repeat), id)
    await this.data.put(`${duePrefix}${suffix}`, { id, at } satisfies Due)
    await this.data.put(`${sessionPrefix(record.sessionId)}${suffix}`, id)
  }

  private async settle(record: PendingWakeUp, settled: SettledWakeUp) {
    const { id, at } = record.wakeUp
    const { sessionId } = record
    const suffix = `${timeKey(at)}:${id}`
    await this.data.put(recordKey(id), settled)
    await this.data.delete(repeatKey(record.repeat))
    await this.data.delete(`${duePrefix}${suffix}`)
    await this.data.delete(`${sessionPrefix(sessionId)}${suffix}`)
  }

  end(record: PendingWakeUp): Promise<void> {
    return this.settle(record, { stage: 'ended', sessionId: record.sessionId })
  }

  async fire(record: PendingWakeUp, messageId: string): Promise<void> {
    const { wakeUp, orgId, sessionId, senderUserId } = record
    const delivery = {
      id: wakeUp.id,
      orgId,
      sessionId,
      senderUserId,
      messageId,
      at: wakeUp.at,
    }
    await this.settle(record, {
      stage: 'fired',
      sessionId,
      delivery,
      answered: false,
    })
    await this.data.put(messageKey(messageId), delivery.id)
    await this.data.put(`${resumePrefix}${delivery.id}`, delivery)
  }

  async firedForMessages(
    messageIds: readonly string[],
  ): Promise<Map<string, FiredWakeUpDelivery>> {
    const deliveries = new Map<string, FiredWakeUpDelivery>()
    if (!messageIds.length) return deliveries
    await this.indexFiredMessages()
    for (const messageId of messageIds) {
      const id = await this.data.get<string>(messageKey(messageId))
      if (id === undefined) continue
      const record = await this.record(id)
      if (record?.stage === 'fired' && record.delivery?.messageId === messageId)
        deliveries.set(messageId, { ...record, delivery: record.delivery })
    }
    return deliveries
  }

  async answer(record: FiredWakeUpDelivery): Promise<void> {
    if (record.answered === true) return
    const { id } = record.delivery
    await this.data.put(recordKey(id), { ...record, answered: true })
    await this.finishResume(id)
  }

  /** Older fired records have a delivery but no lookup by message ID. */
  private async indexFiredMessages(): Promise<void> {
    if (await this.data.get<boolean>(messageIndexKey)) return
    let startAfter: string | undefined
    for (;;) {
      const page = await this.data.list<WakeUpRecord>({
        prefix: recordPrefix,
        startAfter,
        limit: 64,
      })
      for (const [key, record] of page) {
        if (record.stage === 'fired' && record.delivery)
          await this.data.put(
            messageKey(record.delivery.messageId),
            record.delivery.id,
          )
        startAfter = key
      }
      if (page.size < 64) break
    }
    await this.data.put(messageIndexKey, true)
  }

  async cancelFromTurn(sessionId: string, turnId: string): Promise<string[]> {
    const cancelled: string[] = []
    for await (const record of this.pendingRecords(sessionId)) {
      if (record.setterTurnId !== turnId) continue
      await this.end(record)
      cancelled.push(record.wakeUp.id)
    }
    return cancelled
  }

  async pending(sessionId: string): Promise<WakeUp[]> {
    const wakeUps: WakeUp[] = []
    for await (const record of this.pendingRecords(sessionId))
      wakeUps.push(record.wakeUp)
    return wakeUps
  }

  private async *pendingRecords(
    sessionId: string,
  ): AsyncGenerator<PendingWakeUp> {
    let startAfter: string | undefined
    for (;;) {
      const page = await this.data.list<string>({
        prefix: sessionPrefix(sessionId),
        startAfter,
        limit: 64,
      })
      if (!page.size) return
      for (const [key, id] of page) {
        const record = await this.record(id)
        if (record?.stage === 'pending') yield record
        startAfter = key
      }
    }
  }

  async due(now: number): Promise<Due[]> {
    const page = await this.data.list<Due>({ prefix: duePrefix, limit: 64 })
    return [...page.values()].filter(({ at }) => at <= now)
  }

  async next(): Promise<number | null> {
    const page = await this.data.list<Due>({ prefix: duePrefix, limit: 1 })
    return [...page.values()][0]?.at ?? null
  }

  async deliveryForMessage(
    messageId: string,
    wakeUpId?: string,
  ): Promise<WakeUpResume | undefined> {
    if (wakeUpId !== undefined) {
      const record = await this.record(wakeUpId)
      if (record?.stage !== 'fired') return undefined
      const delivery =
        record.delivery ??
        (await this.data.get<WakeUpResume>(`${resumePrefix}${wakeUpId}`))
      return delivery?.messageId === messageId ? delivery : undefined
    }
    // Older scheduled commands carry only the message ID.
    let startAfter: string | undefined
    for (;;) {
      const page = await this.data.list<WakeUpResume>({
        prefix: resumePrefix,
        startAfter,
        limit: 64,
      })
      if (!page.size) return undefined
      for (const [key, receipt] of page) {
        if (receipt.messageId === messageId) return receipt
        startAfter = key
      }
    }
  }

  async resumes(): Promise<WakeUpResume[]> {
    return [
      ...(
        await this.data.list<WakeUpResume>({ prefix: resumePrefix, limit: 64 })
      ).values(),
    ]
  }

  async hasResume(): Promise<boolean> {
    return (await this.data.list({ prefix: resumePrefix, limit: 1 })).size > 0
  }

  async finishResume(id: string): Promise<void> {
    await this.data.delete(`${resumePrefix}${id}`)
  }

  async restoreResumes(
    deliveries: readonly WakeUpResume[],
    at: number,
  ): Promise<void> {
    if (!deliveries.length) return
    for (const delivery of deliveries)
      await this.data.put(`${resumePrefix}${delivery.id}`, delivery)
    const previous = await this.data.get<number>(SESSION_WAKE_UP_ALARM)
    await this.data.put(SESSION_WAKE_UP_ALARM, Math.min(previous ?? at, at))
  }

  async endDelivery(receipt: WakeUpResume): Promise<void> {
    await this.data.put(recordKey(receipt.id), {
      stage: 'ended',
      sessionId: receipt.sessionId,
    } satisfies SettledWakeUp)
    await this.data.delete(messageKey(receipt.messageId))
    await this.finishResume(receipt.id)
  }

  async endDeliveryForMessage(
    messageId: string,
    wakeUpId?: string,
  ): Promise<void> {
    const delivery = await this.deliveryForMessage(messageId, wakeUpId)
    if (delivery) await this.endDelivery(delivery)
  }
}
