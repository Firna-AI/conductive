/** Workerd clears an incoming request's signal when a fetch forwards it. */
export function ownedRequestSignal(caller: AbortSignal): AbortSignal {
  const controller = new AbortController()
  const abort = () => controller.abort(caller.reason)
  if (caller.aborted) abort()
  else caller.addEventListener('abort', abort, { once: true })
  return controller.signal
}
