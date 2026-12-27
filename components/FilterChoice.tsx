'use client';

export function FilterChoice({
  legend,
  name,
  ariaLabel,
  value,
  options,
  onChange,
}: {
  legend: string;
  name?: string;
  ariaLabel: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <fieldset className="filter-choice">
      <legend>{legend}</legend>
      {name ? <input type="hidden" name={name} value={value} aria-label={ariaLabel} /> : <input type="hidden" aria-label={ariaLabel} value={value} readOnly />}
      <div className="filter-choice-pills" role="group" aria-label={ariaLabel}>
        {options.map(option => (
          <button
            key={option.value || 'any'}
            type="button"
            className={value === option.value ? 'filter-pill is-active' : 'filter-pill'}
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export const BED_OPTIONS = [
  { value: '', label: 'Any' },
  { value: '1', label: '1+' },
  { value: '2', label: '2+' },
  { value: '3', label: '3+' },
  { value: '4', label: '4+' },
  { value: '5', label: '5+' },
];

export const BATH_OPTIONS = BED_OPTIONS.filter(option => option.value !== '5');

export function FilterSheetHead({ onClose }: { onClose: () => void }) {
  return (
    <div className="filter-sheet-head">
      <span className="filter-sheet-handle" aria-hidden="true" />
      <div className="filter-sheet-title">
        <strong>Filters</strong>
        <button type="button" className="filter-sheet-close" aria-label="Close filters" onClick={onClose}>×</button>
      </div>
    </div>
  );
}
