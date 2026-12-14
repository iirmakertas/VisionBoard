import { useEffect, useState } from 'react'
import { UNLOCK_DATE } from '../lib/constants'

function diff(target) {
  const targetMs = target instanceof Date ? target.getTime() : Number(target)
  const ms = Math.max(0, targetMs - Date.now())
  const s = ms > 0 ? Math.ceil(ms / 1000) : 0
  return {
    done: ms <= 0,
    days: Math.floor(s / 86400),
    hours: Math.floor((s % 86400) / 3600),
    minutes: Math.floor((s % 3600) / 60),
    seconds: s % 60,
  }
}

export default function useCountdown(target = UNLOCK_DATE) {
  const [t, setT] = useState(() => diff(target))
  useEffect(() => {
    setT(diff(target))
    const id = setInterval(() => setT(diff(target)), 250)
    return () => clearInterval(id)
  }, [target])
  return t
}
