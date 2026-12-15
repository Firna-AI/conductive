import { DurableObject } from 'cloudflare:workers'
import { ChatGptEgress } from './index'

type EgressEnvironment = ConstructorParameters<typeof ChatGptEgress>[1] & {
  PROXY_ORIGIN: string
}

/** Uses the production forwards with a loopback HTTP port in place of Docker. */
export class TestEgress extends ChatGptEgress {
  constructor(state: DurableObjectState, env: EgressEnvironment) {
    super(state, env, {
      running: true,
      images: {},
      start() {},
      monitor: () => new Promise<void>(() => {}),
      setInactivityTimeout: async () => {},
      getTcpPort: () => ({
        fetch(input, init) {
          const url = new URL(input instanceof Request ? input.url : input)
          return fetch(
            new URL(url.pathname + url.search, env.PROXY_ORIGIN),
            init,
          )
        },
      }),
    })
  }
}

interface CallerEnvironment {
  CALLER: DurableObjectNamespace<TestEgressCaller>
  CHATGPT_EGRESS: Fetcher
}

/** Aborts the service-binding request from its owning Worker. */
export class TestEgressCaller extends DurableObject<CallerEnvironment> {
  private readonly controller = new AbortController()

  override async fetch(request: Request): Promise<Response> {
    if (new URL(request.url).pathname === '/abort') {
      this.controller.abort()
      return new Response(null, { status: 204 })
    }
    try {
      return await this.env.CHATGPT_EGRESS.fetch(request, {
        signal: this.controller.signal,
      })
    } catch (error) {
      if (this.controller.signal.aborted)
        return new Response(null, { status: 499 })
      throw error
    }
  }
}

export const caller = {
  fetch(request, env) {
    return env.CALLER.getByName('caller').fetch(request)
  },
} satisfies ExportedHandler<CallerEnvironment>

export { default } from './index'
