// Spike only: a short message for buttons that are in the final UI but not built yet.
import { useEffect } from 'react'
import { create } from 'zustand'

const useToastStore = create<{ text: string | null; show: (text: string) => void; hide: () => void }>()((set) => ({
  text: null,
  show: (text) => set({ text }),
  hide: () => set({ text: null }),
}))

/** Call from a button that is not built in the spike. */
export const notInSpike = (what: string) => useToastStore.getState().show(`${what}: not in the spike yet`)

export const Toast = () => {
  const { text, hide } = useToastStore()
  useEffect(() => {
    if (!text) return
    const t = setTimeout(hide, 2200)
    return () => clearTimeout(t)
  }, [text, hide])
  if (!text) return null
  return (
    <div className="fixed inset-x-0 bottom-28 z-[60] mx-auto w-fit max-w-[90%] rounded-full bg-card-2 px-4 py-2.5 text-[15px] shadow-lg" role="status">
      {text}
    </div>
  )
}
