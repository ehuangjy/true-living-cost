import { LogoMark } from './Icons';

export type Route = 'home' | 'compare';

interface Props {
  route: Route;
  go: (route: Route) => void;
  /** Scroll to a section on the home page (navigates home first if needed). */
  scrollTo: (id: string) => void;
}

export function SiteHeader({ route, go, scrollTo }: Props) {
  return (
    <header className="site-header">
      <div className="container site-header-inner">
        <a
          href="#"
          className="brand-link"
          onClick={(e) => {
            e.preventDefault();
            go('home');
          }}
        >
          <LogoMark />
          <span className="wordmark">
            True<span>Living</span>Cost
          </span>
        </a>
        <nav className="site-nav" aria-label="Main">
          <button type="button" className={route === 'compare' ? 'is-active' : ''} onClick={() => go('compare')}>
            Compare costs
          </button>
          <button type="button" onClick={() => scrollTo('neighborhoods')}>
            Neighborhoods
          </button>
          <button type="button" onClick={() => scrollTo('how-it-works')}>
            How it works
          </button>
          <button type="button" onClick={() => scrollTo('data')}>
            Our data
          </button>
        </nav>
        <button type="button" className="btn-primary" onClick={() => go('compare')}>
          Start comparing
        </button>
      </div>
    </header>
  );
}
