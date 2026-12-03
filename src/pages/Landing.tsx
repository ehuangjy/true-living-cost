import { useMemo, useState } from 'react';
import { AREAS, AREA_BY_ID, HUB_INDEX } from '../data/areas';
import { HUBS } from '../data/hubs';
import { GOAL_LABEL, type Answers, type Goal } from '../lib/profile';
import { LIVE_SNAPSHOT } from '../data/live';
import { PHOTOS, type Photo } from '../data/photos';
import { calculate } from '../engine/calculate';
import { compare } from '../engine/compare';
import { DEFAULT_STATE } from '../lib/state';
import { usd } from '../lib/format';
import {
  IconArrowRight,
  IconBasket,
  IconBox,
  IconCar,
  IconChart,
  IconCompare,
  IconHome,
  IconLandmark,
  IconPin,
  IconShield,
  IconTrain,
} from '../components/site/Icons';

interface Props {
  /** Open the calculator for this place, work location and optional picks. */
  onStart: (answers: Answers) => void;
  onExample: () => void;
  /** Go straight to the calculator, skipping the guided questions. */
  onOpenCalculator: () => void;
}

const FEATURED = ['jc', 'hoboken', 'astoria', 'wburg', 'pslope', 'lic', 'uws', 'montclair'];

const monthYear = (iso: string | null | undefined) =>
  iso ? new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }) : null;

function Img({ photo, className, eager }: { photo?: Photo; className?: string; eager?: boolean }) {
  if (!photo) return <div className={`img-fallback ${className ?? ''}`} aria-hidden="true" />;
  return <img className={className} src={photo.src} alt={photo.alt} loading={eager ? 'eager' : 'lazy'} decoding="async" />;
}

function taxNote(areaId: string) {
  const a = AREA_BY_ID[areaId];
  if (a.tax === 'YONKERS') return 'Yonkers surcharge';
  if (a.tax === 'NYC') return 'NYC income tax';
  return 'No NYC income tax';
}

export function Landing({ onStart, onExample, onOpenCalculator }: Props) {
  const [currentId, setCurrentId] = useState('');
  const [goal, setGoal] = useState<Goal>('save');
  // Cards show the commute to Midtown; the guided start asks where you actually work.
  const hub = 'MID' as const;
  const start = (consider?: string[]) => onStart({ goals: [goal], currentId: currentId || undefined, consider });
  const rentAsOf = monthYear(LIVE_SNAPSHOT?.sources.rent.asOf);
  const regions = Array.from(new Set(AREAS.map((a) => a.region)));

  // The worked example uses the same engine and data as the calculator.
  const story = useMemo(() => {
    const cur = DEFAULT_STATE.scenarios[0];
    const jc = DEFAULT_STATE.scenarios.find((s) => s.areaId === 'jc')!;
    const hh = DEFAULT_STATE.household;
    const a = calculate(cur, hh);
    const b = calculate(jc, hh);
    return { cur: a, alt: b, cmp: compare(a, b, hh) };
  }, []);

  const receipt = story.alt;
  const receiptLines = [
    { icon: <IconHome size={18} />, label: 'Rent', value: receipt.inputs.rent, first: true },
    { icon: <IconHome size={18} />, label: 'Utilities, laundry, insurance', value: receipt.byCategory.housing - receipt.inputs.rent },
    { icon: <IconTrain size={18} />, label: 'PATH and subway fares', value: receipt.byCategory.transport },
    { icon: <IconLandmark size={18} />, label: 'State income tax', value: receipt.byCategory.taxes },
    { icon: <IconBasket size={18} />, label: 'Groceries and everyday costs', value: receipt.byCategory.living },
    { icon: <IconShield size={18} />, label: 'Safety', value: receipt.byCategory.safety },
    { icon: <IconBox size={18} />, label: 'Moving, spread over 3 years', value: receipt.byCategory.oneTime },
  ];

  return (
    <div className="landing">
      {/* Hero */}
      <section className="hero" aria-labelledby="hero-title">
        <Img photo={PHOTOS.hero} className="hero-img" eager />
        <div className="hero-shade" aria-hidden="true" />
        <div className="container hero-inner">
          <h1 id="hero-title">Cheaper rent isn’t always cheaper.</h1>
          <p className="hero-sub">
            See what it really costs to live in 22 neighborhoods across New York City, New Jersey and Westchester. Rent, commute, taxes and the costs
            listings leave out.
          </p>
          <form
            className="search"
            onSubmit={(e) => {
              e.preventDefault();
              start();
            }}
          >
            <label className="search-field" htmlFor="hero-current">
              <IconPin size={20} />
              <span>
                <small>Where do you live now?</small>
                <select id="hero-current" value={currentId} onChange={(e) => setCurrentId(e.target.value)}>
                  <option value="">Choose, or skip if you’re moving here</option>
                  {regions.map((r) => (
                    <optgroup key={r} label={r}>
                      {AREAS.filter((a) => a.region === r).map((a) => (
                        <option key={a.id} value={a.id}>{a.name}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </span>
            </label>
            <label className="search-field" htmlFor="hero-goal">
              <IconCompare size={20} />
              <span>
                <small>What are you looking for?</small>
                <select id="hero-goal" value={goal} onChange={(e) => setGoal(e.target.value as Goal)}>
                  {(Object.keys(GOAL_LABEL) as Goal[]).map((g) => (
                    <option key={g} value={g}>{GOAL_LABEL[g]}</option>
                  ))}
                </select>
              </span>
            </label>
            <button type="submit" className="btn-primary btn-lg">
              Get started
              <IconArrowRight size={18} />
            </button>
          </form>
          <p className="hero-note">A few quick questions, about 2 minutes. Free, no sign-up.{rentAsOf ? ` Rents from Zillow data, ${rentAsOf}.` : ''}</p>
          <button type="button" className="hero-skip" onClick={onOpenCalculator}>
            Skip the questions and open the calculator
          </button>
        </div>
      </section>

      {/* Featured neighborhoods */}
      <section className="section" id="neighborhoods" aria-labelledby="nb-title">
        <div className="container">
          <div className="section-head">
            <div>
              <h2 id="nb-title">Popular places to compare</h2>
              <p className="section-sub">
                Typical 1-bedroom rent, and the commute to {HUBS[hub].name}. Pick one to include it in your comparison.
              </p>
            </div>
            <button type="button" className="link-btn" onClick={() => start()}>
              Compare all 22 neighborhoods <IconArrowRight size={16} />
            </button>
          </div>
          <ul className="cards">
            {FEATURED.map((id) => {
              const a = AREA_BY_ID[id];
              const minutes = a.minutes[HUB_INDEX[hub]];
              return (
                <li key={id}>
                  <button type="button" className="card" onClick={() => start([id])}>
                    <div className="card-media">
                      <Img photo={PHOTOS[id]} className="card-img" />
                      <span className="card-tag">{a.region}</span>
                    </div>
                    <div className="card-body">
                      <span className="card-price">
                        {usd(a.rent1br)}
                        <small>/mo</small>
                      </span>
                      <span className="card-name">{a.name}</span>
                      <span className="card-meta">
                        {(
                          <span>
                            <IconTrain size={15} /> {minutes} min
                          </span>
                        )}
                        <span>
                          <IconLandmark size={15} /> {taxNote(id)}
                        </span>
                      </span>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Hidden costs */}
      <section className="section section-tint" aria-labelledby="hidden-title">
        <div className="container split">
          <div className="split-copy">
            <h2 id="hidden-title">Rent is only the first line of the bill</h2>
            <p className="section-sub">
              Listings show rent. Your budget also pays for getting to work, your city’s income tax, a car where you need one, and the move itself. We add it all
              up so you can compare places on what you would actually spend.
            </p>
            <ul className="features">
              <li>
                <span className="feature-icon"><IconTrain /></span>
                <strong>Commute</strong>
                <span>Subway, PATH, NJ Transit and Metro-North fares, plus the hours you spend on them.</span>
              </li>
              <li>
                <span className="feature-icon"><IconLandmark /></span>
                <strong>City income tax</strong>
                <span>Living in NYC adds about 3 to 4% city income tax. Across the river, it doesn’t apply.</span>
              </li>
              <li>
                <span className="feature-icon"><IconCar /></span>
                <strong>Car and parking</strong>
                <span>Insurance, garage, tolls and congestion pricing where a car comes with the address.</span>
              </li>
              <li>
                <span className="feature-icon"><IconShield /></span>
                <strong>Safety</strong>
                <span>Reported crime near each neighborhood, from NYPD data, and what it tends to cost you.</span>
              </li>
              <li>
                <span className="feature-icon"><IconBasket /></span>
                <strong>Everyday prices</strong>
                <span>Groceries, sales tax and local price levels, which differ more than you’d think.</span>
              </li>
              <li>
                <span className="feature-icon"><IconBox /></span>
                <strong>The move itself</strong>
                <span>Movers, fees and your deposit, spread over the years you plan to stay.</span>
              </li>
            </ul>
          </div>
          <figure className="receipt" aria-label="Example monthly cost for a 1-bedroom in Jersey City">
            <div className="receipt-head">
              <Img photo={PHOTOS.jc} className="receipt-thumb" />
              <div>
                <strong>Jersey City (Downtown)</strong>
                <span>1 bedroom · works in Midtown</span>
              </div>
            </div>
            <ul>
              {receiptLines.map((l) => (
                <li key={l.label} className={l.first ? 'is-rent' : ''}>
                  <span className="receipt-icon">{l.icon}</span>
                  <span>{l.label}</span>
                  <span className="receipt-val">{usd(l.value)}</span>
                </li>
              ))}
            </ul>
            <div className="receipt-total">
              <span>True monthly cost</span>
              <strong>{usd(receipt.monthly)}</strong>
            </div>
            <figcaption>Example for a single person earning $120,000. Your numbers will differ.</figcaption>
          </figure>
        </div>
      </section>

      {/* How it works */}
      <section className="section" id="how-it-works" aria-labelledby="how-title">
        <div className="container">
          <h2 id="how-title" className="center">How it works</h2>
          <ol className="steps">
            <li>
              <span className="step-icon"><IconPin /></span>
              <strong>Tell us about today and your goals</strong>
              <span>A few quick questions about your home, rent, work and what you want from a move.</span>
            </li>
            <li>
              <span className="step-icon"><IconCompare /></span>
              <strong>Get places that fit</strong>
              <span>We suggest neighborhoods that match your goals, and you can add any others you’re considering.</span>
            </li>
            <li>
              <span className="step-icon"><IconChart /></span>
              <strong>See your true monthly cost</strong>
              <span>Every cost side by side, what you’d save each year, and how fast a move pays for itself.</span>
            </li>
          </ol>
        </div>
      </section>

      {/* Story */}
      <section className="story" aria-labelledby="story-title">
        <Img photo={PHOTOS.story} className="story-img" />
        <div className="story-shade" aria-hidden="true" />
        <div className="container story-inner">
          <div className="story-card">
            <p className="story-kicker">Upper West Side or Jersey City?</p>
            <h2 id="story-title">
              The real difference is <span className="good">{usd(-story.cmp.deltaMonthly)} a month</span>.
            </h2>
            <p>
              Rent in Jersey City looks {usd(story.cmp.rentSavings)} a month cheaper than a {usd(story.cur.inputs.rent)} apartment uptown. Add PATH fares, drop
              the NYC city income tax, spread out the cost of moving, and the gap grows.
            </p>
            <button type="button" className="btn-primary" onClick={onExample}>
              See the full comparison <IconArrowRight size={18} />
            </button>
          </div>
        </div>
      </section>

      {/* Data */}
      <section className="section" id="data" aria-labelledby="data-title">
        <div className="container">
          <h2 id="data-title" className="center">Built on public data, refreshed every week</h2>
          <p className="section-sub center narrow">
            These are planning estimates, not quotes. Every number can be changed to match a real listing, fare or insurance quote.
          </p>
          <dl className="sources">
            <div>
              <dt>Rents</dt>
              <dd>Zillow Observed Rent Index, by ZIP code{rentAsOf ? `, ${rentAsOf}` : ''}</dd>
            </div>
            <div>
              <dt>Safety</dt>
              <dd>NYPD complaint data from NYC Open Data, updated quarterly</dd>
            </div>
            <div>
              <dt>Transit</dt>
              <dd>MTA, PATH, NJ Transit and Metro-North fare tables</dd>
            </div>
            <div>
              <dt>Taxes</dt>
              <dd>New York State, New York City and New Jersey income tax brackets</dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="cta-band" aria-labelledby="cta-title">
        <div className="container cta-inner">
          <h2 id="cta-title">Thinking about a move? Find out what it really costs.</h2>
          <button type="button" className="btn-light btn-lg" onClick={() => start()}>
            Start comparing <IconArrowRight size={18} />
          </button>
        </div>
      </section>
    </div>
  );
}
