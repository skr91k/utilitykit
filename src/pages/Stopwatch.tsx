import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSEO } from '../utils/useSEO'

const pad = (n: number) => String(n).padStart(2, '0')

// 'MM:SS.cc', with hours in front once past the first hour
const fmt = (ms: number) => {
  const cs = Math.floor(ms / 10) % 100
  const s = Math.floor(ms / 1000)
  const h = Math.floor(s / 3600)
  return `${h ? `${h}:` : ''}${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}.${pad(cs)}`
}

const btn = 'px-6 py-3 rounded-md font-bold cursor-pointer disabled:opacity-40 disabled:cursor-default'

export function Stopwatch() {
  useSEO({
    title: 'Stopwatch',
    description: 'Online stopwatch with laps — start, pause, lap and reset.',
    keywords: 'stopwatch, lap timer, online stopwatch',
  })

  // Elapsed = banked time from earlier runs + time since the current run started.
  // Computed from timestamps, so it stays exact even when the tab is in the background.
  const [banked, setBanked] = useState(0)
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const [laps, setLaps] = useState<number[]>([])  // total elapsed at each lap, oldest first

  const running = startedAt !== null
  const elapsed = banked + (running ? now - startedAt : 0)

  useEffect(() => {
    if (!running) return
    let id: number
    const frame = () => { setNow(Date.now()); id = requestAnimationFrame(frame) }
    id = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(id)
  }, [running])

  const start = () => { const t = Date.now(); setNow(t); setStartedAt(t) }
  const pause = () => { setBanked(banked + Date.now() - startedAt!); setStartedAt(null) }
  const reset = () => { setBanked(0); setStartedAt(null); setLaps([]) }
  const lap = () => setLaps(l => [...l, banked + Date.now() - startedAt!])

  const splits = laps.map((t, i) => t - (laps[i - 1] ?? 0))
  const fastest = splits.length > 1 ? Math.min(...splits) : -1
  const slowest = splits.length > 1 ? Math.max(...splits) : -1

  return (
    <div className="min-h-screen bg-[#121212] text-[#f0f0f0] flex flex-col items-center p-4 pt-8">
      <div className="w-full max-w-[640px]">
        <Link to="/" className="inline-flex items-center gap-1.5 mb-4 px-3 py-1.5 rounded border border-[#333] text-sm text-gray-400 hover:border-[#555] hover:text-gray-200 transition-all">← Home</Link>
        <h1 className="text-center text-[#00bfff] text-2xl font-bold mb-8">Stopwatch</h1>

        <div className="rounded-lg border border-[#333] bg-[#1a1a1a] py-10 px-4 text-center">
          <div className="font-mono font-bold tabular-nums leading-none text-[clamp(2.75rem,13vw,6rem)] text-gray-100">{fmt(elapsed)}</div>
          {running && laps.length > 0 && (
            <div className="mt-3 font-mono tabular-nums text-gray-500">Lap {laps.length + 1} · {fmt(elapsed - laps[laps.length - 1])}</div>
          )}
        </div>

        <div className="flex gap-3 justify-center mt-4">
          {running ? (
            <>
              <button onClick={lap} className={`${btn} border! border-[#444]! bg-[#262626]! text-gray-200 hover:bg-[#333]!`}>Lap</button>
              <button onClick={pause} className={`${btn} bg-[#f59e0b]! text-[#0b0b0b]`}>Pause</button>
            </>
          ) : (
            <>
              <button onClick={reset} disabled={elapsed === 0} className={`${btn} border! border-[#444]! bg-[#262626]! text-gray-200 hover:bg-[#333]!`}>Reset</button>
              <button onClick={start} className={`${btn} bg-gradient-to-r from-[#8a2be2] to-[#00bfff] text-white`}>{elapsed ? 'Resume' : 'Start'}</button>
            </>
          )}
        </div>

        {laps.length > 0 && (
          <ul className="mt-6 divide-y divide-[#2a2a2a] rounded-lg border border-[#333] bg-[#1a1a1a]">
            {splits.map((s, i) => ({ s, i })).reverse().map(({ s, i }) => (
              <li key={i} className="flex justify-between px-4 py-2 font-mono tabular-nums text-sm">
                <span className="text-gray-400">Lap {i + 1}</span>
                <span className={s === fastest ? 'text-green-400' : s === slowest ? 'text-red-400' : 'text-gray-200'}>{fmt(s)}</span>
                <span className="text-gray-500">{fmt(laps[i])}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
