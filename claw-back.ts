import { flushSync } from 'react-dom'
import { useLayoutEffect, useRef } from 'react'

// Push entries when screens open, never as a substitute for a consumed Back.
// Keep the listener mounted when a demo unmounts and the practice shelf returns.
type Handler = () => void
const layers: Handler[] = []
let page: Handler | undefined
let pageDepth = 0
let removing = false
const marker = 'clawRabbitBack'
function depth() {
  return Number(history.state?.[marker]) || 0
}
function syncEntry() {
  if (removing) return
  const wanted = pageDepth + layers.length
  try {
    const current = depth()
    if (current > wanted) {
      // The player used an on-screen close/home button, not browser Back.
      removing = true
      history.go(wanted - current)
    } else {
      for (let n = current + 1; n <= wanted; n++)
        history.pushState({ ...history.state, [marker]: n }, '')
    }
  } catch {
    // A sandboxed embed can deny history access. The on-screen controls still work.
    removing = false
  }
}

export function useBrowserBack() {
  useLayoutEffect(() => {
    const pop = () => {
      if (!removing && depth() < pageDepth + layers.length) {
        flushSync(() => {
          gameBack()
        })
      }
      removing = false
      syncEntry()
    }
    window.addEventListener('popstate', pop)
    return () => window.removeEventListener('popstate', pop)
  }, [])
}

export function gameBack() {
  const action = layers[layers.length - 1] ?? page
  action?.()
  return !!action
}

export function useGameBack(level: number, action: Handler) {
  const latest = useRef(action)
  latest.current = action
  useLayoutEffect(() => {
    page = level ? () => latest.current() : undefined
    pageDepth = level
    queueMicrotask(syncEntry)
    return () => {
      page = undefined
      pageDepth = 0
      queueMicrotask(syncEntry)
    }
  }, [level])
}

export function useBackLayer(active: boolean, action: Handler) {
  const latest = useRef(action)
  latest.current = action
  useLayoutEffect(() => {
    if (!active) return
    const close = () => latest.current()
    layers.push(close)
    queueMicrotask(syncEntry)
    return () => {
      layers.splice(layers.indexOf(close), 1)
      queueMicrotask(syncEntry)
    }
  }, [active])
}
