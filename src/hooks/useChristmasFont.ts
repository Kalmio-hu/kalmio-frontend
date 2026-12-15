import { useEffect } from 'react'

/** Loads Playfair Display, the display face of the Christmas campaign, only on the pages that use it. */
export function useChristmasFont(enabled = true) {
  useEffect(() => {
    if (!enabled) return
    const id = 'kalmio-christmas-font'
    if (document.getElementById(id)) return
    const link = document.createElement('link')
    link.id = id
    link.rel = 'stylesheet'
    link.href = 'https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,700;1,500&display=swap'
    document.head.appendChild(link)
  }, [enabled])
}
