import { useEffect, useState } from 'react'
import type { PaymentLink } from './model'
import { nextBoundary } from './expiry'

export const MAX_DELAY = 2_147_483_647

export function useExpiryClock(links: readonly PaymentLink[]) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    function synchronize() {
      clearTimeout(timer)
      const snapshot = Date.now()
      setNow(snapshot)
      const next = nextBoundary(links, snapshot)
      if (Number.isFinite(next)) timer = setTimeout(synchronize, Math.min(MAX_DELAY, next - snapshot))
    }
    function onVisibility() {
      if (document.visibilityState === 'visible') synchronize()
    }
    synchronize()
    window.addEventListener('focus', synchronize)
    window.addEventListener('pageshow', synchronize)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('focus', synchronize)
      window.removeEventListener('pageshow', synchronize)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [links])
  return [now, setNow] as const
}
