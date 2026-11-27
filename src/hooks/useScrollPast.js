import { useEffect, useState } from 'react'

/** True once the page has scrolled past `offset` px; updates at most once per frame. */
export function useScrollPast(offset) {
  const [past, setPast] = useState(
    () => typeof window !== 'undefined' && window.scrollY > offset,
  )

  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      setPast(window.scrollY > offset)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [offset])

  return past
}
