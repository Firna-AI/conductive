import { act } from 'react'
import { onTestFinished, vi } from 'vitest'

/**
 * Test kit of scroll boxes, for test files that run in happy-dom, which
 * keeps any scroll offset and has no `ResizeObserver`. Tests only. Call
 * `vi.unstubAllGlobals()` after each test.
 */

/** The px that the content of each box passes it sideways. */
const sideways = 400

/**
 * Lays out each scroll box with `range(box)` px to scroll down and
 * `sideways` px to scroll sideways, as a browser keeps a scroll position
 * between 0 and the size that the content passes the box. As in happy-dom,
 * a write of the position sends no `scroll` event. `resize` calls the size
 * observers, as a browser does after the content changes its size.
 */
export function layOut(range: (box: Element) => number) {
  const across = new WeakMap<Element, number>()
  const down = new WeakMap<Element, number>()
  const observers = new Set<() => void>()
  vi.stubGlobal(
    'ResizeObserver',
    class {
      private readonly call: () => void
      constructor(callback: (entries: readonly unknown[]) => void) {
        this.call = () => callback([])
        observers.add(this.call)
      }
      observe() {}
      unobserve() {}
      disconnect() {
        observers.delete(this.call)
      }
    },
  )
  const axes = [
    ['scrollTop', down, range],
    ['scrollLeft', across, () => sideways],
  ] as const
  for (const [name, offsets, size] of axes) {
    const saved = Object.getOwnPropertyDescriptor(Element.prototype, name)
    if (!saved) throw new Error(`happy-dom has no ${name}`)
    Object.defineProperty(Element.prototype, name, {
      configurable: true,
      get(this: Element) {
        return offsets.get(this) ?? 0
      },
      set(this: Element, value: number) {
        offsets.set(this, Math.min(size(this), Math.max(0, value)))
      },
    })
    onTestFinished(() => {
      Object.defineProperty(Element.prototype, name, saved)
    })
  }
  return {
    resize: () =>
      act(async () => {
        for (const call of observers) call()
      }),
  }
}
