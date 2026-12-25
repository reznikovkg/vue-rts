import { getCurrentInstance, onBeforeUnmount } from 'vue'

export const createRafLoop = (callback, options = {}) => {
  const { interval = 0, immediate = false, autoStart = true } = options
  let frameId = 0
  let lastTime = 0
  let accumulator = 0
  let running = false

  const tick = (time) => {
    if (!running) return
    const delta = lastTime ? time - lastTime : 0
    lastTime = time
    accumulator += delta

    if (interval <= 0 || accumulator >= interval) {
      const elapsed = interval <= 0 ? delta : accumulator
      accumulator = 0
      callback(elapsed, time)
    }

    frameId = requestAnimationFrame(tick)
  }

  const start = () => {
    if (running || typeof window === 'undefined') return
    running = true
    lastTime = 0
    accumulator = 0
    if (immediate) callback(0, 0)
    frameId = requestAnimationFrame(tick)
  }

  const stop = () => {
    running = false
    if (frameId) cancelAnimationFrame(frameId)
    frameId = 0
    lastTime = 0
    accumulator = 0
  }

  if (autoStart) start()
  if (getCurrentInstance()) onBeforeUnmount(stop)

  return {
    start,
    stop,
    isRunning: () => running,
  }
}
