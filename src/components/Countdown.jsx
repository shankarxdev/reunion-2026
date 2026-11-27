import { useEffect, useState } from 'react'
import { useEvent } from '../hooks/useEventSettings'

function getParts(target) {
  const diff = Math.max(0, target - Date.now())
  const totalSec = Math.floor(diff / 1000)
  return {
    days: Math.floor(totalSec / 86400),
    hours: Math.floor((totalSec % 86400) / 3600),
    minutes: Math.floor((totalSec % 3600) / 60),
    seconds: totalSec % 60,
    done: diff === 0,
  }
}

/** One digit that rolls: the old value slides up and out while the new one rises in. */
function Digit({ value }) {
  const [current, setCurrent] = useState(value)
  const [previous, setPrevious] = useState(null)

  if (value !== current) {
    setPrevious(current)
    setCurrent(value)
  }

  return (
    <span className="digit-slot">
      <span className="invisible">{current}</span>
      {previous !== null && (
        <span key={`out-${previous}-${current}`} className="digit-out absolute inset-x-0" aria-hidden="true">
          {previous}
        </span>
      )}
      <span key={`in-${current}`} className={`absolute inset-x-0 ${previous !== null ? 'digit-in' : ''}`}>
        {current}
      </span>
    </span>
  )
}

function Unit({ value, label }) {
  const padded = String(value).padStart(2, '0')
  return (
    <div className="flex flex-col items-center px-2 py-5 sm:py-7">
      <span
        className="flex font-display text-4xl font-medium leading-none text-cream lining-nums tabular-nums sm:text-5xl lg:text-6xl"
      >
        {padded.split('').map((digit, i) => (
          <Digit key={padded.length - i} value={digit} />
        ))}
      </span>
      <span className="mt-3 text-[10px] font-semibold uppercase tracking-[0.24em] text-mist">
        {label}
      </span>
    </div>
  )
}

export default function Countdown() {
  const { event } = useEvent()
  const target = new Date(event.startIso).getTime()
  const [parts, setParts] = useState(() => getParts(target))

  useEffect(() => {
    setParts(getParts(target))
    const id = setInterval(() => setParts(getParts(target)), 1000)
    return () => clearInterval(id)
  }, [target])

  if (parts.done) {
    return (
      <div className="rounded-2xl border border-gold/25 bg-night-2/70 px-6 py-8 text-center">
        <p className="font-display text-3xl italic text-gold">It&apos;s tonight</p>
        <p className="mt-2 text-sm text-mist">See you on the dance floor.</p>
      </div>
    )
  }

  return (
    <div
      className="relative overflow-hidden rounded-2xl border border-cream/10 bg-night-2/70"
      role="timer"
      aria-label="Time until the reunion"
    >
      <div className="grid grid-cols-4 divide-x divide-cream/10">
        <Unit value={parts.days} label="Days" />
        <Unit value={parts.hours} label="Hours" />
        <Unit value={parts.minutes} label="Minutes" />
        <Unit value={parts.seconds} label="Seconds" />
      </div>
      <span
        className="minute-progress absolute inset-x-0 bottom-0 h-px origin-left bg-linear-to-r from-gold/0 via-gold/70 to-gold"
        style={{ scale: `${(60 - parts.seconds) / 60} 1` }}
        data-reset={parts.seconds === 59}
        aria-hidden="true"
      />
    </div>
  )
}
