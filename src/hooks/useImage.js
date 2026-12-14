import { useEffect, useState } from 'react'

const cache = new Map()

/** Konva için görsel yükler (CORS-anonim; export sırasında tuvalin "tainted" olmaması için). */
export default function useImage(src) {
  const [state, setState] = useState(() => {
    const c = src && cache.get(src)
    return c ? { image: c, status: 'loaded' } : { image: null, status: src ? 'loading' : 'idle' }
  })

  useEffect(() => {
    if (!src) {
      setState({ image: null, status: 'idle' })
      return
    }
    if (cache.has(src)) {
      setState({ image: cache.get(src), status: 'loaded' })
      return
    }
    let active = true
    setState({ image: null, status: 'loading' })
    const img = new window.Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      cache.set(src, img)
      if (active) setState({ image: img, status: 'loaded' })
    }
    img.onerror = () => active && setState({ image: null, status: 'failed' })
    img.src = src
    return () => {
      active = false
    }
  }, [src])

  return [state.image, state.status]
}
