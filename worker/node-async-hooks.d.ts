// The generated runtime types declare no `node:` module. The flag
// `nodejs_als` in `wrangler.jsonc` gives the Worker this one. The test
// typecheck leaves this file out and uses `@types/node` instead.
declare module 'node:async_hooks' {
  export class AsyncLocalStorage<T> {
    getStore(): T | undefined
    run<R>(store: T, callback: () => R): R
    exit<R>(callback: () => R): R
  }
}
