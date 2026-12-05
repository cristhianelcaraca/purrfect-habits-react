// O Mochi é um SVG; a prop "mood" ('normal' | 'happy' | 'wink') escolhe os olhos e a boca
export default function Mochi({ mood = 'normal', className = '' }) {
  const s = '#1E1B4B'
  return (
    <svg viewBox="0 0 220 220" className={className} aria-hidden="true">
      <path d="M168 155C205 145 212 105 185 95C168 88 162 115 172 130" fill="#F8FAFC" stroke={s} strokeWidth="5" strokeLinecap="round" />
      <path d="M52 75C42 42 72 35 86 58Z" fill="#F1F5F9" stroke={s} strokeWidth="5" />
      <path d="M168 75C178 42 148 35 134 58Z" fill="#F1F5F9" stroke={s} strokeWidth="5" />
      <ellipse cx="110" cy="168" rx="56" ry="42" fill="#fff" stroke={s} strokeWidth="5" />
      <path d="M44 108C32 105 32 122 46 125C36 134 46 148 62 145C78 158 142 158 158 145C174 148 184 134 174 125C188 122 188 105 176 108C178 72 150 52 110 52C70 52 42 72 44 108Z" fill="#fff" stroke={s} strokeWidth="5" />
      <path d="M47 84Q110 72 173 84L170 98Q110 86 50 98Z" fill="#A855F7" stroke={s} strokeWidth="4.5" />
      {mood === 'normal' && <g><circle cx="80" cy="112" r="14" fill={s} /><circle cx="76" cy="107" r="5" fill="#fff" /><circle cx="140" cy="112" r="14" fill={s} /><circle cx="136" cy="107" r="5" fill="#fff" /></g>}
      {mood === 'happy' && <path d="M67 115Q80 100 93 115M127 115Q140 100 153 115" fill="none" stroke={s} strokeWidth="5" strokeLinecap="round" />}
      {mood === 'wink' && <g><circle cx="80" cy="112" r="14" fill={s} /><circle cx="76" cy="107" r="5" fill="#fff" /><path d="M127 113Q140 102 153 113" fill="none" stroke={s} strokeWidth="5" strokeLinecap="round" /></g>}
      <ellipse cx="62" cy="126" rx="9" ry="5" fill="#FB7185" opacity=".55" />
      <ellipse cx="158" cy="126" rx="9" ry="5" fill="#FB7185" opacity=".55" />
      <path d="M104 116Q110 113 116 116Q113 122 110 122Q107 122 104 116Z" fill="#FB7185" stroke={s} strokeWidth="2.5" />
      {mood === 'happy'
        ? <path d="M98 126Q110 142 122 126Z" fill="#FB7185" stroke={s} strokeWidth="3" />
        : <path d="M97 127Q103.5 133 110 125Q116.5 133 123 127" fill="none" stroke={s} strokeWidth="3.5" strokeLinecap="round" />}
      <path d="M32 118L54 121M30 128L53 127M188 118L166 121M190 128L167 127" stroke={s} strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="86" cy="196" rx="16" ry="12" fill="#fff" stroke={s} strokeWidth="4.5" />
      <ellipse cx="134" cy="196" rx="16" ry="12" fill="#fff" stroke={s} strokeWidth="4.5" />
    </svg>
  )
}
