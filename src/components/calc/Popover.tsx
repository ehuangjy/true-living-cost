import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

interface Props {
  label: string;
  summary: ReactNode;
  children: ReactNode;
  align?: 'left' | 'right';
}

/** A filter chip that opens a small panel of inputs below it. Closes on outside click, Escape or Done. */
export function Popover({ label, summary, children, align = 'left' }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="chip-wrap" ref={ref}>
      <button type="button" className={`chip${open ? ' is-open' : ''}`} aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}>
        <span className="chip-label">{label}</span>
        <span className="chip-value">{summary}</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {open && (
        <div className={`popover popover-${align}`} id={id} role="dialog" aria-label={label}>
          <div className="popover-body">{children}</div>
          <div className="popover-foot">
            <button type="button" className="btn-primary" onClick={() => setOpen(false)}>
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
