import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSEO } from '../utils/useSEO'

const H24_KEY = 'clock24h'
const pad = (n: number) => String(n).padStart(2, '0')

export function Clock() {
  useSEO({
    title: 'Clock',
    description: 'Live digital clock with seconds — 12 or 24 hour, date and time zone.',
    keywords: 'clock, digital clock, live clock, current time, seconds',
  })

  const [now, setNow] = useState(() => new Date())
  const [h24, setH24] = useState(() => localStorage.getItem(H24_KEY) !== 'false')

  // Tick right on each second boundary so the display never lags the real clock
  useEffect(() => {
    let id: ReturnType<typeof setTimeout>
    const tick = () => {
      const d = new Date()
      setNow(d)
      id = setTimeout(tick, 1000 - d.getMilliseconds())
    }
    tick()
    return () => clearTimeout(id)
  }, [])

  const toggle = () => setH24(v => { localStorage.setItem(H24_KEY, String(!v)); return !v })

  const hours = now.getHours()
  const shownHours = h24 ? pad(hours) : pad(hours % 12 || 12)
  const ampm = hours < 12 ? 'AM' : 'PM'

  return (
    <div className="min-h-screen bg-[#121212] text-[#f0f0f0] flex flex-col items-center p-4 pt-8">
      <div className="w-full max-w-[640px]">
        <Link to="/" className="inline-flex items-center gap-1.5 mb-4 px-3 py-1.5 rounded border border-[#333] text-sm text-gray-400 hover:border-[#555] hover:text-gray-200 transition-all">← Home</Link>
        <h1 className="text-center text-[#00bfff] text-2xl font-bold mb-8">Clock</h1>

        <div className="rounded-lg border border-[#333] bg-[#1a1a1a] py-10 px-4 text-center">
          <div className="font-mono font-bold tabular-nums leading-none text-[clamp(3rem,15vw,7rem)] text-gray-100">
            {shownHours}<span className="text-[#00bfff]">:</span>{pad(now.getMinutes())}<span className="text-[#00bfff]">:</span>{pad(now.getSeconds())}
            {!h24 && <span className="ml-3 text-[0.3em] text-gray-400 align-top">{ampm}</span>}
          </div>
          <div className="mt-6 text-gray-300 text-lg">
            {now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </div>
          <div className="mt-1 text-gray-500 text-sm">{Intl.DateTimeFormat().resolvedOptions().timeZone}</div>
        </div>

        <div className="flex justify-center mt-4">
          <button onClick={toggle} className="px-4 py-2 rounded-md border! border-[#444]! bg-[#262626]! text-gray-200 text-sm font-semibold cursor-pointer hover:bg-[#333]!">
            {h24 ? 'Switch to 12-hour' : 'Switch to 24-hour'}
          </button>
        </div>
      </div>
    </div>
  )
}
