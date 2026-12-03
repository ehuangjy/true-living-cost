import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AREA_BY_ID } from '../data/areas';
import { PHOTOS } from '../data/photos';
import { LineItemTable } from '../components/LineItemTable';
import { ChangesPanel } from '../components/calc/DetailPanels';
import { CostSkyline } from '../components/breakdown/CostSkyline';
import { CommuteClocks } from '../components/breakdown/CommuteClocks';
import { PaybackChart } from '../components/breakdown/PaybackChart';
import { Receipts } from '../components/breakdown/Receipts';
import { IconArrowRight } from '../components/site/Icons';
import { CATEGORIES, CATEGORY_LABEL } from '../engine/types';
import { recurringMonthly } from '../engine/compare';
import { useComparison } from '../lib/useComparison';
import type { AppState } from '../lib/state';
import { usd, usdSigned } from '../lib/format';
import { useBaseline } from '../lib/baselineContext';

interface Props {
  state: AppState;
  onBack: () => void;
  onOpenPlace: (areaId: string) => void;
}

interface Slide {
  id: string;
  nav: string;
  title?: string;
  takeaway?: ReactNode;
  body: ReactNode;
}

/** The full detail behind the calculator's summary, presented one category per screen. */
export function Breakdown({ state, onBack, onOpenPlace }: Props) {
  const base = useBaseline();
  const { hh, results, current, comparisons, best } = useComparison(state);
  const [active, setActive] = useState(0);
  const [itemsView, setItemsView] = useState<'receipts' | 'itemized' | 'table'>('receipts');
  const slideRefs = useRef<(HTMLElement | null)[]>([]);
  const activeRef = useRef(0);
  const name = (id: string) => AREA_BY_ID[id].name;
  const curName = name(current.scenario.areaId);
  const n = comparisons.length;

  // Snap the page one slide at a time while this page is open.
  useEffect(() => {
    document.documentElement.classList.add('snap-slides');
    return () => document.documentElement.classList.remove('snap-slides');
  }, []);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const i = Number((e.target as HTMLElement).dataset.index);
          activeRef.current = i;
          setActive(i);
        }
      },
      { threshold: 0.55 },
    );
    slideRefs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [results.length]);

  const go = (i: number) => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    slideRefs.current[i]?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  };

  // One wheel or trackpad flick moves exactly one slide. Browsers differ in how they snap small wheel
  // scrolls, so the page decides. Scrollable areas, slides taller than the screen and the footer
  // keep normal scrolling.
  useEffect(() => {
    const HEADER = 69;
    let locked = false;
    let acc = 0;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      const inner = (e.target as HTMLElement).closest('.items-table');
      if (inner) {
        const atTop = inner.scrollTop <= 0;
        const atEnd = inner.scrollTop + inner.clientHeight >= inner.scrollHeight - 1;
        if ((e.deltaY > 0 && !atEnd) || (e.deltaY < 0 && !atTop)) return;
      }
      const slides = slideRefs.current;
      const i = activeRef.current;
      const box = slides[i]?.getBoundingClientRect();
      if (box) {
        if (e.deltaY > 0 && box.bottom > window.innerHeight + 2) return;
        if (e.deltaY < 0 && box.top < HEADER - 2) return;
      }
      if (e.deltaY > 0 && i >= slides.length - 1) return;
      e.preventDefault();
      if (locked) return;
      acc += e.deltaY;
      if (Math.abs(acc) < 24) return;
      const next = Math.max(0, Math.min(slides.length - 1, i + (acc > 0 ? 1 : -1)));
      acc = 0;
      locked = true;
      activeRef.current = next;
      setActive(next);
      go(next);
      window.setTimeout(() => (locked = false), 750);
    };
    window.addEventListener('wheel', onWheel, { passive: false });
    return () => window.removeEventListener('wheel', onWheel);
  }, []);

  // One plain takeaway per slide, computed from the same numbers the visuals use.
  const cheapest = results.reduce((a, b) => (b.monthly < a.monthly ? b : a));
  const costsTakeaway = cheapest.scenario.isCurrent ? (
    <>{curName} is already the cheapest of these places.</>
  ) : (
    <>
      <strong>{name(cheapest.scenario.areaId)}</strong> is the cheapest at {usd(cheapest.monthly)} a month, <span className="good">{usd(current.monthly - cheapest.monthly)} less</span> than {curName}.
    </>
  );
  const biggest = comparisons
    .flatMap((c) => CATEGORIES.map((k) => ({ c, k, v: c.categoryDelta[k] })))
    .sort((a, b) => Math.abs(b.v) - Math.abs(a.v))[0];
  const changesTakeaway = biggest ? (
    <>
      <strong>{CATEGORY_LABEL[biggest.k]}</strong> makes the biggest difference: <span className={biggest.v < 0 ? 'good' : 'bad'}>{usdSigned(biggest.v)} a month</span> in {name(biggest.c.result.scenario.areaId)}.
    </>
  ) : null;
  const remote = hh.workHub === 'REMOTE';
  const focus = best && best.verdict === 'saves' ? best.result : comparisons[0]?.result;
  const timeTakeaway = remote ? (
    <>You work from home, so none of these places adds a commute.</>
  ) : (
    <>
      Today you spend about <strong>{Math.round(current.commuteHoursPerMonth)} hours a month</strong> commuting, roughly {Math.round((current.commuteHoursPerMonth * 12) / 24)} full days a year.
      {focus && <> From {name(focus.scenario.areaId)} it would be {Math.round(focus.commuteHoursPerMonth)} hours.</>}
    </>
  );
  const curRec = recurringMonthly(current, hh);
  const fastest = comparisons
    .map((c) => ({ c, be: curRec - c.recurringMonthly > 0 ? c.result.oneTimeTotal / (curRec - c.recurringMonthly) : Infinity }))
    .sort((a, b) => a.be - b.be)[0];
  const paybackTakeaway =
    fastest && fastest.be <= hh.yearsStaying * 12 ? (
      <>
        A move to <strong>{name(fastest.c.result.scenario.areaId)}</strong> pays for itself in{' '}
        <span className="good">{fastest.be < 1 ? 'under a month' : `${Math.ceil(fastest.be)} month${Math.ceil(fastest.be) === 1 ? '' : 's'}`}</span>.
      </>
    ) : (
      <>None of these moves pays for itself within {hh.yearsStaying} years.</>
    );
  const topItem = [...current.items].sort((a, b) => b.monthly - a.monthly)[0];
  const itemsTakeaway = topItem ? (
    <>
      {topItem.label} is <strong>{Math.round((topItem.monthly / current.monthly) * 100)}%</strong> of what you spend in {curName} each month.
    </>
  ) : null;

  const slides: Slide[] = [
    {
      id: 'intro',
      nav: 'Overview',
      body: (
        <div className="intro">
          <button type="button" className="back-link" onClick={onBack}>
            <IconArrowRight size={16} style={{ transform: 'rotate(180deg)' }} /> Back to your comparison
          </button>
          <h1>Full breakdown</h1>
          <p className="intro-lede">
            <strong>{curName}</strong>, {base.phrase}, against {n} place{n === 1 ? '' : 's'}. Five short views, one at a time. Click a place to see its own page.
          </p>
          <ul className="intro-places">
            {results.map((r) => {
              const c = comparisons.find((x) => x.result.scenario.id === r.scenario.id);
              const photo = PHOTOS[r.scenario.areaId];
              return (
                <li key={r.scenario.id} className={r.scenario.isCurrent ? 'is-now' : ''}>
                  <button type="button" className="intro-open" onClick={() => onOpenPlace(r.scenario.areaId)} aria-label={`See ${name(r.scenario.areaId)}`} />
                  {photo ? <img src={photo.src} alt={photo.alt} /> : <div className="img-fallback" aria-hidden="true" />}
                  <strong title={name(r.scenario.areaId)}>{name(r.scenario.areaId)}</strong>
                  <span>
                    {usd(r.monthly)}/mo
                    {r.scenario.isCurrent ? <small> {base.short}</small> : c && c.verdict !== 'wash' ? <em className={c.deltaMonthly < 0 ? 'good' : 'bad'}> {c.deltaMonthly < 0 ? `−${usd(c.deltaMonthly)}` : `+${usd(c.deltaMonthly)}`}</em> : null}
                  </span>
                </li>
              );
            })}
          </ul>
          <button type="button" className="scroll-cue" onClick={() => go(1)}>
            Start <span aria-hidden="true">↓</span>
          </button>
        </div>
      ),
    },
    { id: 'costs', nav: 'Costs', title: 'Costs', takeaway: costsTakeaway, body: <CostSkyline results={results} comparisons={comparisons} /> },
    { id: 'changes', nav: 'Changes', title: 'Changes', takeaway: changesTakeaway, body: <ChangesPanel comparisons={comparisons} /> },
    {
      id: 'time',
      nav: 'Commute',
      title: 'Commute',
      takeaway: timeTakeaway,
      body: remote ? (
        <p className="empty">No commute to compare.</p>
      ) : (
        <>
          <CommuteClocks results={results} />
          <p className="viz-note">
            Each clock shows the one-way commute as a slice of an hour, at {hh.officeDaysPerWeek} office day{hh.officeDaysPerWeek === 1 ? '' : 's'} a week.{' '}
            {hh.countTimeAsMoney ? `Counted in your totals at ${usd(hh.valueOfTime)} an hour.` : 'Not counted in your totals.'}
          </p>
        </>
      ),
    },
    {
      id: 'payback',
      nav: 'Payback',
      title: 'Payback',
      takeaway: paybackTakeaway,
      body:
        n > 0 ? (
          <>
            <PaybackChart comparisons={comparisons} current={current} hh={hh} />
            <p className="viz-note">
              Every move starts below zero by its moving costs, then gains what you save each month over your {hh.yearsStaying}-year stay. Dots mark the month each
              one pays for itself. Hover to see any month.
            </p>
          </>
        ) : (
          <p className="empty">Add a place to compare.</p>
        ),
    },
    {
      id: 'items',
      nav: 'Line items',
      title: 'Line items',
      takeaway: itemsTakeaway,
      body: (
        <>
          <div className="items-toggle">
            <div className="seg-control" role="radiogroup" aria-label="Show line items as">
              {(
                [
                  ['receipts', 'Receipts'],
                  ['itemized', 'Itemized'],
                  ['table', 'One table'],
                ] as const
              ).map(([v, label]) => (
                <button key={v} type="button" role="radio" aria-checked={itemsView === v} className={itemsView === v ? 'on' : ''} onClick={() => setItemsView(v)}>
                  {label}
                </button>
              ))}
            </div>
            <button type="button" className="btn-outline" onClick={onBack}>
              Back to your comparison
            </button>
          </div>
          {itemsView === 'table' ? (
            <div className="items-table">
              <LineItemTable results={results} hh={hh} />
            </div>
          ) : (
            <Receipts results={results} hh={hh} itemized={itemsView === 'itemized'} />
          )}
        </>
      ),
    },
  ];
  const total = slides.length - 1;

  return (
    <div className="breakdown">
      {slides.map((s, i) => (
        <section
          key={s.id}
          className={`slide slide-${s.id}${active === i ? ' is-active' : ''}`}
          data-index={i}
          ref={(el) => {
            slideRefs.current[i] = el;
          }}
          aria-labelledby={s.title ? `slide-${s.id}` : undefined}
          aria-label={s.title ? undefined : 'Overview'}
        >
          <div className="container slide-inner">
            {s.title && (
              <header className="slide-head">
                <span className="slide-count">
                  {String(i).padStart(2, '0')} <small>/ {String(total).padStart(2, '0')}</small>
                </span>
                <div>
                  <h2 id={`slide-${s.id}`}>{s.title}</h2>
                  {s.takeaway && <p className="takeaway">{s.takeaway}</p>}
                </div>
              </header>
            )}
            <div className="slide-body">{s.body}</div>
          </div>
        </section>
      ))}

      <nav className="slide-rail" aria-label="Slides">
        {slides.map((s, i) => (
          <button key={s.id} type="button" className={active === i ? 'on' : ''} aria-current={active === i ? 'true' : undefined} onClick={() => go(i)}>
            <span className="rail-dot" aria-hidden="true" />
            <span className="rail-label">{s.nav}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
