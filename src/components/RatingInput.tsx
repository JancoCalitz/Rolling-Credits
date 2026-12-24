interface Props {
  value: number | null
  onChange: (v: number | null) => void
}

/** 0–10 in half points, or not rated. */
export function RatingInput({ value, onChange }: Props) {
  return (
    <div className="rating-input">
      <div className="rating-row">
        <input
          type="range"
          min={0}
          max={10}
          step={0.5}
          value={value ?? 5}
          className={value == null ? 'unset' : ''}
          aria-label="Fun rating out of 10"
          aria-valuetext={value == null ? 'Not rated' : `${value} out of 10`}
          onChange={(e) => onChange(Number(e.target.value))}
        />
        <output className="rating-value">{value == null ? '–' : value}</output>
      </div>
      <div className="rating-actions">
        <button type="button" className="btn-small" onClick={() => onChange(Math.max(0, (value ?? 5) - 0.5))} aria-label="Half a point less">−½</button>
        <button type="button" className="btn-small" onClick={() => onChange(Math.min(10, (value ?? 5) + 0.5))} aria-label="Half a point more">+½</button>
        {value != null && <button type="button" className="btn-small" onClick={() => onChange(null)}>Not rated</button>}
      </div>
    </div>
  )
}
