interface Props {
  value: number | null
  onChange: (v: number | null) => void
}

const STEP = 0.25

/** 0–10 in quarter points, or not rated. */
export function RatingInput({ value, onChange }: Props) {
  const nudge = (d: number) => onChange(Math.min(10, Math.max(0, Math.round(((value ?? 5) + d) / STEP) * STEP)))
  return (
    <div className="rating-input">
      <div className="rating-row">
        <input
          type="range"
          min={0}
          max={10}
          step={STEP}
          value={value ?? 5}
          className={value == null ? 'unset' : ''}
          aria-label="Fun rating out of 10"
          aria-valuetext={value == null ? 'Not rated' : `${value} out of 10`}
          onChange={(e) => onChange(Number(e.target.value))}
        />
        <output className="rating-value">{value == null ? '–' : value}</output>
      </div>
      <div className="rating-actions">
        <button type="button" className="btn-small" onClick={() => nudge(-STEP)} aria-label="A quarter point less">−¼</button>
        <button type="button" className="btn-small" onClick={() => nudge(STEP)} aria-label="A quarter point more">+¼</button>
        {value != null && <button type="button" className="btn-small" onClick={() => onChange(null)}>Not rated</button>}
      </div>
    </div>
  )
}
