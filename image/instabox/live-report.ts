import { HttpError } from '../../worker/http'
import { ProviderError } from '../../worker/sandbox/errors'
import { CheckError } from '../live-input'

export type Facts = Record<string, unknown>

/** A safe word for a failure: never a provider message or raw output. */
export function failureWord(error: unknown): string {
  if (error instanceof CheckError) return error.message
  if (error instanceof ProviderError)
    return `provider ${error.kind} ${error.status} ${error.providerCode ?? '-'}`
  if (error instanceof HttpError) return `http ${error.status} ${error.code}`
  return error instanceof Error ? error.name : 'unknown'
}

/** Writes progress lines for the operator. They hold no provider output. */
export function progress(text: string): void {
  process.stderr.write(`instabox live: ${text}\n`)
}

/**
 * The measured facts of each step. A failed step keeps its facts so far and
 * a safe failure word, and the run goes on.
 */
export class LiveReport {
  readonly steps: Record<string, Facts> = {}
  readonly failed: string[] = []

  async step<T>(
    name: string,
    run: (facts: Facts) => Promise<T>,
  ): Promise<T | null> {
    const facts: Facts = {}
    this.steps[name] = facts
    const started = Date.now()
    progress(`${name} started`)
    try {
      const value = await run(facts)
      facts.ok = true
      return value
    } catch (error) {
      facts.ok = false
      facts.error = failureWord(error)
      this.failed.push(name)
      progress(`${name} failed: ${facts.error}`)
      return null
    } finally {
      facts.ms = Date.now() - started
      progress(
        `${name} ended after ${Math.round((Date.now() - started) / 1000)} s`,
      )
    }
  }
}

/** Runs one fact read, and keeps a failure word in place of its value. */
export async function attempt<T>(
  read: () => Promise<T>,
): Promise<T | { error: string }> {
  try {
    return await read()
  } catch (error) {
    return { error: failureWord(error) }
  }
}
