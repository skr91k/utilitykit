import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSEO } from '../utils/useSEO'

const pad = (n: number) => String(n).padStart(2, '0')

const fmt = (ms: number) => {
  const s = Math.ceil(ms / 1000)
  const h = Math.floor(s / 3600)
  return `${h ? `${pad(h)}:` : ''}${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`
}

const PRESETS = [1, 3, 5, 10, 15, 30, 60]  // minutes
const LAST_KEY = 'timerLastMs'

const btn = 'px-6 py-3 rounded-md font-bold cursor-pointer disabled:opacity-40 disabled:cursor-default'
const field = 'w-20 p-2 rounded-md border border-[#333] bg-[#1e1e1e] text-center font-mono text-2xl tabular-nums focus:outline-none focus:border-[#00bfff]'

// Three short beeps, repeated by the caller until dismissed. Web Audio needs no sound file.
const beep = (ctx: AudioContext) => {
  for (let i = 0; i < 3; i++) {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.value = 880
    osc.connect(gain).connect(ctx.destination)
    const t = ctx.currentTime + i * 0.25
    gain.gain.setValueAtTime(0.3, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2)
    osc.start(t)
    osc.stop(t + 0.2)
  }
}

export function Timer() {
  useSEO({
    title: 'Timer',
    description: 'Countdown timer with presets and an alarm — set hours, minutes and seconds.',
    keywords: 'timer, countdown, countdown timer, kitchen timer, alarm',
  })

  const initial = Number(localStorage.getItem(LAST_KEY)) || 5 * 60_000
  const [h, setH] = useState(Math.floor(initial / 3_600_000))
  const [m, setM] = useState(Math.floor(initial / 60_000) % 60)
  const [s, setS] = useState(Math.floor(initial / 1000) % 60)

  // While running, endsAt drives everything; while paused, remaining holds the time left.
  const [endsAt, setEndsAt] = useState<number | null>(null)
  const [remaining, setRemaining] = useState<number | null>(null)  // null = not started
  const [total, setTotal] = useState(0)
  const [now, setNow] = useState(() => Date.now())
  const [ringing, setRinging] = useState(false)
  const audio = useRef<AudioContext | null>(null)

  const running = endsAt !== null
  const left = running ? Math.max(0, endsAt - now) : remaining ?? 0
  const setMs = (h * 3600 + m * 60 + s) * 1000

  useEffect(() => {
    if (!running) return
    const id = setInterval(() => setNow(Date.now()), 200)
    return () => clearInterval(id)
  }, [running])

  useEffect(() => {
    if (running && left === 0) {
      setEndsAt(null)
      setRemaining(null)
      setRinging(true)
    }
  }, [running, left])

  useEffect(() => {
    if (!ringing) return
    const ctx = audio.current
    if (ctx) beep(ctx)
    const id = ctx ? setInterval(() => beep(ctx), 1500) : undefined
    navigator.vibrate?.([300, 150, 300, 150, 300])
    return () => clearInterval(id)
  }, [ringing])

  // The tab title shows the countdown, so it can be watched from another tab
  useEffect(() => {
    const base = 'Timer | Utility Kit'
    document.title = ringing ? "⏰ Time's up!" : remaining !== null || running ? `${fmt(left)} · ${base}` : base
    return () => { document.title = base }
  }, [left, running, remaining, ringing])

  const begin = (ms: number) => {
    // Created on a click so the browser allows it to play sound later
    audio.current ??= new AudioContext()
    void audio.current.resume()
    const t = Date.now()
    setNow(t)
    setEndsAt(t + ms)
    setRinging(false)
  }

  const start = () => {
    if (!setMs) return
    localStorage.setItem(LAST_KEY, String(setMs))
    setTotal(setMs)
    begin(setMs)
  }
  const preset = (min: number) => {
    setH(Math.floor(min / 60)); setM(min % 60); setS(0)
    localStorage.setItem(LAST_KEY, String(min * 60_000))
    setTotal(min * 60_000)
    begin(min * 60_000)
  }
  const pause = () => { setRemaining(left); setEndsAt(null) }
  const resume = () => begin(remaining!)
  const reset = () => { setEndsAt(null); setRemaining(null); setRinging(false) }
  const addMinute = () => {
    setTotal(t => t + 60_000)
    if (running) setEndsAt(e => e! + 60_000)
    else setRemaining(r => r! + 60_000)
  }

  const active = running || remaining !== null
  const clamp = (v: string, max: number) => Math.min(max, Math.max(0, Math.floor(Number(v) || 0)))
  const progress = total ? left / total : 0

  return (
    <div className="min-h-screen bg-[#121212] text-[#f0f0f0] flex flex-col items-center p-4 pt-8">
      <div className="w-full max-w-[640px]">
        <Link to="/" className="inline-flex items-center gap-1.5 mb-4 px-3 py-1.5 rounded border border-[#333] text-sm text-gray-400 hover:border-[#555] hover:text-gray-200 transition-all">← Home</Link>
        <h1 className="text-center text-[#00bfff] text-2xl font-bold mb-8">Timer</h1>

        <div className={`rounded-lg border bg-[#1a1a1a] py-10 px-4 text-center ${ringing ? 'border-red-500 animate-pulse' : 'border-[#333]'}`}>
          {ringing ? (
            <div className="font-bold text-[clamp(2.5rem,11vw,5rem)] text-red-400">Time's up!</div>
          ) : active ? (
            <>
              <div className="font-mono font-bold tabular-nums leading-none text-[clamp(3rem,15vw,7rem)] text-gray-100">{fmt(left)}</div>
              <div className="mt-6 h-1.5 rounded-full bg-[#2a2a2a] overflow-hidden">
                <div className="h-full bg-gradient-to-r from-[#8a2be2] to-[#00bfff] transition-[width] duration-200" style={{ width: `${progress * 100}%` }} />
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center gap-2">
              <label className="flex flex-col items-center gap-1 text-xs text-gray-500">
                <input type="number" inputMode="numeric" min={0} max={99} value={h} onChange={e => setH(clamp(e.target.value, 99))} onFocus={e => e.target.select()} className={field} />
                hours
              </label>
              <span className="text-3xl text-gray-500 pb-5">:</span>
              <label className="flex flex-col items-center gap-1 text-xs text-gray-500">
                <input type="number" inputMode="numeric" min={0} max={59} value={m} onChange={e => setM(clamp(e.target.value, 59))} onFocus={e => e.target.select()} className={field} />
                min
              </label>
              <span className="text-3xl text-gray-500 pb-5">:</span>
              <label className="flex flex-col items-center gap-1 text-xs text-gray-500">
                <input type="number" inputMode="numeric" min={0} max={59} value={s} onChange={e => setS(clamp(e.target.value, 59))} onFocus={e => e.target.select()} className={field} />
                sec
              </label>
            </div>
          )}
        </div>

        <div className="flex gap-3 justify-center mt-4">
          {ringing ? (
            <button onClick={reset} className={`${btn} bg-red-500! text-white`}>Dismiss</button>
          ) : running ? (
            <>
              <button onClick={reset} className={`${btn} border! border-[#444]! bg-[#262626]! text-gray-200 hover:bg-[#333]!`}>Cancel</button>
              <button onClick={addMinute} className={`${btn} border! border-[#444]! bg-[#262626]! text-gray-200 hover:bg-[#333]!`}>+1 min</button>
              <button onClick={pause} className={`${btn} bg-[#f59e0b]! text-[#0b0b0b]`}>Pause</button>
            </>
          ) : remaining !== null ? (
            <>
              <button onClick={reset} className={`${btn} border! border-[#444]! bg-[#262626]! text-gray-200 hover:bg-[#333]!`}>Cancel</button>
              <button onClick={addMinute} className={`${btn} border! border-[#444]! bg-[#262626]! text-gray-200 hover:bg-[#333]!`}>+1 min</button>
              <button onClick={resume} className={`${btn} bg-gradient-to-r from-[#8a2be2] to-[#00bfff] text-white`}>Resume</button>
            </>
          ) : (
            <button onClick={start} disabled={!setMs} className={`${btn} bg-gradient-to-r from-[#8a2be2] to-[#00bfff] text-white`}>Start</button>
          )}
        </div>

        {!active && !ringing && (
          <div className="flex flex-wrap gap-2 justify-center mt-6">
            {PRESETS.map(p => (
              <button key={p} onClick={() => preset(p)} className="px-3 py-1.5 rounded-md border! border-[#333]! bg-[#1e1e1e]! text-sm text-gray-300 cursor-pointer hover:border-[#555]!">
                {p < 60 ? `${p} min` : `${p / 60} hr`}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
