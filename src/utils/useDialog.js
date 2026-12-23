/**
 * Verhalten für Dialogfenster: Fokus hinein, Tab bleibt im Fenster, Escape schließt,
 * danach steht der Fokus wieder auf dem Knopf, der das Fenster geöffnet hat.
 * Aufruf in der Dialog-Komponente, ref an das Element mit role="dialog" (tabIndex -1).
 */
import { useEffect, useRef } from 'react'

const FOKUSSIERBAR = 'button:not(:disabled), a[href], input:not(:disabled), select, textarea'

export function useDialog(offen, onClose) {
  const ref = useRef(null)
  const schliessen = useRef(onClose)
  schliessen.current = onClose

  useEffect(() => {
    const el = ref.current
    if (!offen || !el) return undefined
    const vorher = document.activeElement
    el.focus()
    const taste = (e) => {
      if (e.key === 'Escape') { schliessen.current(); return }
      if (e.key !== 'Tab') return
      const alle = [...el.querySelectorAll(FOKUSSIERBAR)]
      if (!alle.length) return
      const am = document.activeElement
      const ende = e.shiftKey ? alle[0] : alle[alle.length - 1]
      if (am === ende || am === el || !el.contains(am)) {
        e.preventDefault()
        ;(e.shiftKey ? alle[alle.length - 1] : alle[0]).focus()
      }
    }
    document.addEventListener('keydown', taste)
    return () => {
      document.removeEventListener('keydown', taste)
      if (vorher && vorher.focus) vorher.focus()
    }
  }, [offen])
  return ref
}
