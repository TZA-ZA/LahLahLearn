import { type ReactNode, useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { go, icon } from './app';
import { t } from './i18n';

export function Icon({ name, size = 20, className }: { name: string; size?: number; className?: string }) {
  return (
    <span
      className={'fx-ic' + (className ? ' ' + className : '')}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: icon(name, size) }}
    />
  );
}

export function Back({ to, children }: { to: string; children?: ReactNode }) {
  return (
    <button type="button" className="btn sm ghost fx-back" onClick={() => go(to)}>
      <Icon name="arrow" size={15} /> {children ?? t('Back')}
    </button>
  );
}

/** While a child is busy with a question, the footer and the bottom bar step aside. */
export function useQuiet(on: boolean): void {
  useEffect(() => {
    document.documentElement.classList.toggle('fx-quiet', on);
    if (on) window.scrollTo({ top: 0 });
    return () => document.documentElement.classList.remove('fx-quiet');
  }, [on]);
}

/* Whole-screen pages and windows can lie on top of each other, so they are counted: the last one to go frees the page. */
let layers = 0;
function useLayer(): void {
  useEffect(() => {
    layers++;
    document.documentElement.classList.add('fx-lock');
    return () => {
      if (!--layers) document.documentElement.classList.remove('fx-lock');
    };
  }, []);
}

let full = 0;
/** What lies under a whole-screen page is out of reach for the keyboard and for screen readers. */
const under = (off: boolean) =>
  document.querySelectorAll<HTMLElement>('header.top, #main, #dock').forEach(x => {
    x.inert = off;
  });

/** One thing at a time: a whole screen without the header, the bottom bar and the footer. */
export function Full({ children, className, label }: { children: ReactNode; className: string; label?: string }) {
  useQuiet(true);
  useLayer();
  useEffect(() => {
    full++;
    under(true);
    return () => {
      if (!--full) under(false);
    };
  }, []);
  return createPortal(
    <main className={'fx fx-full ' + className} aria-label={label} data-notr="">
      {children}
    </main>,
    document.body,
  );
}

export interface Option<K extends string> {
  id: K;
  label: ReactNode;
  icon?: string;
}

/** A row of choices where one is always on. Arrow keys move between them. */
export function Tabs<K extends string>(props: {
  label: string;
  value: K;
  options: Option<K>[];
  onChange: (k: K) => void;
  small?: boolean;
}) {
  const { label, value, options, onChange, small } = props;
  const ref = useRef<HTMLDivElement>(null);
  const move = (d: number) => {
    const i = options.findIndex(o => o.id === value);
    const next = options[(i + d + options.length) % options.length]!;
    onChange(next.id);
    requestAnimationFrame(() => ref.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus());
  };
  useEffect(() => {
    const on = ref.current?.querySelector<HTMLElement>('[aria-checked="true"]');
    if (on && ref.current) ref.current.scrollLeft = on.offsetLeft - (ref.current.clientWidth - on.offsetWidth) / 2;
  }, [value]);
  return (
    <div
      ref={ref}
      className={'fx-tabs' + (small ? ' sm' : '')}
      role="radiogroup"
      aria-label={label}
      onKeyDown={e => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault();
          move(1);
        }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault();
          move(-1);
        }
      }}
    >
      {options.map(o => (
        <button
          type="button"
          key={o.id}
          role="radio"
          aria-checked={o.id === value}
          tabIndex={o.id === value ? 0 : -1}
          onClick={() => onChange(o.id)}
        >
          {o.icon && <Icon name={o.icon} size={17} />}
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({
  on,
  onChange,
  children,
  hint,
}: {
  on: boolean;
  onChange: (on: boolean) => void;
  children: ReactNode;
  hint?: ReactNode;
}) {
  const id = useId();
  return (
    <button
      type="button"
      className="fx-toggle"
      role="switch"
      aria-checked={on}
      aria-describedby={hint ? id : undefined}
      onClick={() => onChange(!on)}
    >
      <span>
        <b>{children}</b>
        {hint && <small id={id}>{hint}</small>}
      </span>
      <i aria-hidden="true" />
    </button>
  );
}

const FOCUS =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

export function Dialog(props: { label: string; onClose: () => void; children: ReactNode; wide?: boolean; className?: string }) {
  const { label, onClose, children, wide, className } = props;
  const box = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useLayer();
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const el = box.current!;
    (el.querySelector<HTMLElement>('[data-autofocus]') ?? el).focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        close.current();
      }
      if (e.key !== 'Tab') return;
      const f = [...el.querySelectorAll<HTMLElement>(FOCUS)].filter(x => x.offsetParent !== null);
      if (!f.length) return e.preventDefault();
      const first = f[0]!,
        last = f[f.length - 1]!;
      if (e.shiftKey && (document.activeElement === first || document.activeElement === el)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', key, true);
    return () => {
      document.removeEventListener('keydown', key, true);
      before?.focus?.({ preventScroll: true });
    };
  }, []);
  return createPortal(
    <div className="fx fx-veil" data-notr="" onPointerDown={e => e.target === e.currentTarget && onClose()}>
      <div
        ref={box}
        className={'fx-dialog' + (wide ? ' wide' : '') + (className ? ' ' + className : '')}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
      >
        <button type="button" className="fx-x" aria-label={t('Close')} onClick={onClose}>
          <Icon name="x" size={18} />
        </button>
        {children}
      </div>
    </div>,
    document.body,
  );
}

export function Empty({ title, children, action }: { title: ReactNode; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="fx-empty">
      <b>{title}</b>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function Head({ title, children, back, right }: { title: ReactNode; children?: ReactNode; back?: string; right?: ReactNode }) {
  return (
    <header className="fx-head">
      {back && <Back to={back} />}
      <div className="fx-head-row">
        <div>
          <h1>{title}</h1>
          {children && <p>{children}</p>}
        </div>
        {right}
      </div>
    </header>
  );
}
