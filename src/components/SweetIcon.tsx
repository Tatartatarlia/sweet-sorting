import type { SweetId } from '../game/types'

interface Props {
  type: SweetId
  size?: number
}

export function SweetIcon({ type, size = 56 }: Props) {
  return (
    <svg
      className="sweet-icon"
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
    >
      {draw(type)}
    </svg>
  )
}

function draw(type: SweetId) {
  switch (type) {
    case 'cupcake':
      return (
        <>
          <ellipse cx="32" cy="50" rx="16" ry="6" fill="#d9a06a" />
          <path d="M18 34h28l-3 16H21z" fill="#f3c48a" />
          <path d="M16 34c2-12 10-18 16-18s14 6 16 18c-6 4-26 4-32 0z" fill="#ff8fb3" />
          <circle cx="32" cy="16" r="5" fill="#e23d5b" />
          <circle cx="24" cy="28" r="2" fill="#fff" />
          <circle cx="38" cy="27" r="2" fill="#fff" />
        </>
      )
    case 'donut':
      return (
        <>
          <circle cx="32" cy="34" r="18" fill="#e8a15a" />
          <circle cx="32" cy="34" r="18" fill="none" stroke="#f6c48a" strokeWidth="3" />
          <path d="M16 30c6-10 26-12 32 0-8 4-24 4-32 0z" fill="#ff8fb3" />
          <circle cx="32" cy="34" r="6" fill="#fff6ea" />
          <circle cx="24" cy="28" r="1.6" fill="#7c3aed" />
          <circle cx="40" cy="27" r="1.6" fill="#22c55e" />
          <circle cx="36" cy="24" r="1.6" fill="#facc15" />
        </>
      )
    case 'macaron':
      return (
        <>
          <ellipse cx="32" cy="24" rx="16" ry="8" fill="#7dcec0" />
          <rect x="16" y="28" width="32" height="8" rx="3" fill="#fff4d6" />
          <ellipse cx="32" cy="40" rx="16" ry="8" fill="#5bb8aa" />
        </>
      )
    case 'cookie':
      return (
        <>
          <circle cx="32" cy="32" r="18" fill="#d9a066" />
          <circle cx="24" cy="26" r="3" fill="#6b3f24" />
          <circle cx="38" cy="24" r="2.4" fill="#6b3f24" />
          <circle cx="34" cy="36" r="3.2" fill="#6b3f24" />
          <circle cx="22" cy="38" r="2.2" fill="#6b3f24" />
        </>
      )
    case 'icecream':
      return (
        <>
          <path d="M24 34h16l-8 22z" fill="#e8b06a" />
          <circle cx="32" cy="26" r="12" fill="#9fd0ff" />
          <circle cx="24" cy="30" r="8" fill="#ffd0e0" />
          <circle cx="40" cy="30" r="8" fill="#fff1a8" />
          <circle cx="32" cy="16" r="3" fill="#e23d5b" />
        </>
      )
    case 'cake':
      return (
        <>
          <path d="M14 30h36v20H14z" fill="#ffe4ea" />
          <path d="M14 30c6 6 30 6 36 0v-6H14z" fill="#ff8aa0" />
          <rect x="14" y="38" width="36" height="5" fill="#fff" />
          <circle cx="32" cy="18" r="5" fill="#e23d5b" />
        </>
      )
    case 'lollipop':
      return (
        <>
          <rect x="30" y="34" width="4" height="22" rx="2" fill="#f3d2a2" />
          <circle cx="32" cy="24" r="14" fill="#c084fc" />
          <path d="M32 10a14 14 0 0 1 0 28" fill="#f0abfc" />
          <circle cx="32" cy="24" r="5" fill="#fff" />
        </>
      )
    case 'chocolate':
      return (
        <>
          <rect x="14" y="18" width="36" height="30" rx="4" fill="#7a4a32" />
          <path d="M14 28h36M14 38h36M26 18v30M38 18v30" stroke="#5c3422" strokeWidth="2" />
        </>
      )
    case 'pudding':
      return (
        <>
          <ellipse cx="32" cy="46" rx="16" ry="6" fill="#e8b84a" />
          <path d="M16 28c0 12 6 18 16 18s16-6 16-18c-4-8-28-8-32 0z" fill="#f6d36b" />
          <ellipse cx="32" cy="26" rx="16" ry="7" fill="#ffe59a" />
          <circle cx="32" cy="20" r="4" fill="#e23d5b" />
        </>
      )
    case 'candy':
      return (
        <>
          <path d="M10 32l10-8v16z" fill="#fb7185" />
          <path d="M54 32l-10-8v16z" fill="#fb7185" />
          <ellipse cx="32" cy="32" rx="14" ry="10" fill="#fda4af" />
          <path d="M24 28c6 4 10 4 16 0" stroke="#fff" strokeWidth="2" fill="none" />
        </>
      )
    case 'strawberry':
      return (
        <>
          <path d="M32 54c-12-8-16-18-14-26 8-2 20-2 28 0 2 8-2 18-14 26z" fill="#e11d48" />
          <path d="M22 24c4-8 16-8 20 0-6 2-14 2-20 0z" fill="#16a34a" />
          <circle cx="26" cy="34" r="1.4" fill="#ffe4ea" />
          <circle cx="34" cy="38" r="1.4" fill="#ffe4ea" />
          <circle cx="38" cy="32" r="1.4" fill="#ffe4ea" />
        </>
      )
    case 'waffle':
      return (
        <>
          <rect x="14" y="16" width="36" height="34" rx="6" fill="#e8a23a" />
          <path d="M14 27h36M14 38h36M26 16v34M38 16v34" stroke="#c47b1a" strokeWidth="2" />
          <circle cx="32" cy="32" r="4" fill="#fff4d6" />
        </>
      )
  }
}
