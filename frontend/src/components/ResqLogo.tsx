import { useId } from 'react'
import { Link } from 'react-router'

interface ResqLogoProps {
  size?: 'sm' | 'md' | 'lg'
  showText?: boolean
  subtitle?: string
}

const SIZE_MAP = {
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
  lg: 'h-12 w-12',
}

const SVG_SIZE_MAP = {
  sm: 'h-5 w-5',
  md: 'h-7 w-7',
  lg: 'h-8 w-8',
}

export function ResqLogo({
  size = 'md',
  showText = true,
  subtitle = 'BHUBANESWAR • OSDMA OPS',
}: ResqLogoProps) {
  const uid = useId().replace(/:/g, '')
  const gradId = `resqShieldGrad-${uid}`
  const glowId = `resqGlow-${uid}`

  return (
    <Link
      to="/"
      className="group inline-flex cursor-pointer items-center gap-3 rounded-lg transition-opacity hover:opacity-90"
      aria-label="ResQ Grid Home"
    >
      <div
        className={`relative flex shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-emerald-600 shadow-sm ring-1 ring-blue-700/20 ${SIZE_MAP[size]}`}
      >
        <svg
          viewBox="0 0 36 36"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={SVG_SIZE_MAP[size]}
          aria-label="ResQ Grid Shield Pulse Logo"
        >
          <defs>
            <linearGradient id={gradId} x1="4" y1="3" x2="32" y2="33" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#d1fae5" />
            </linearGradient>
            <filter id={glowId} x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="0.8" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <path
            d="M18 3L5.5 8.2V17.4C5.5 25.1 10.8 31.3 18 33.5C25.2 31.3 30.5 25.1 30.5 17.4V8.2L18 3Z"
            fill="rgba(15, 23, 42, 0.25)"
            stroke={`url(#${gradId})`}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M8.5 18.5H12.5L14.8 13.5L17.8 23.5L20.5 16L22.3 18.5H27.5"
            stroke="#ffffff"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter={`url(#${glowId})`}
          />
        </svg>
      </div>
      {showText && (
        <div>
          <div className="bg-gradient-to-r from-blue-700 via-blue-600 to-emerald-600 bg-clip-text text-sm font-extrabold tracking-wider text-transparent">
            ResQ Grid
          </div>
          {subtitle && (
            <div className="text-[10px] font-semibold tracking-wider text-slate-500">
              {subtitle}
            </div>
          )}
        </div>
      )}
    </Link>
  )
}
