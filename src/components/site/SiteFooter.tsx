import { PHOTOS } from '../../data/photos';
import { LogoMark } from './Icons';
import type { Route } from './SiteHeader';

interface Props {
  go: (r: Route) => void;
  scrollTo: (id: string) => void;
}

export function SiteFooter({ go, scrollTo }: Props) {
  const photos = Object.values(PHOTOS);
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <span className="brand-link">
            <LogoMark size={28} />
            <span className="wordmark">
              True<span>Living</span>Cost
            </span>
          </span>
          <p>The full monthly cost of living in New York City, New Jersey and Westchester neighborhoods.</p>
        </div>
        <nav aria-label="Footer">
          <strong>Explore</strong>
          <button type="button" onClick={() => go('compare')}>Compare costs</button>
          <button type="button" onClick={() => scrollTo('neighborhoods')}>Neighborhoods</button>
          <button type="button" onClick={() => scrollTo('how-it-works')}>How it works</button>
        </nav>
        <nav aria-label="About the data">
          <strong>Data</strong>
          <button type="button" onClick={() => scrollTo('data')}>Sources</button>
          <a href="https://github.com/ehuangjy/true-living-cost" target="_blank" rel="noreferrer">Source code</a>
        </nav>
      </div>
      <div className="container footer-legal">
        <p>Estimates for planning only, not financial or tax advice. Your inputs stay in your browser.</p>
        {photos.length > 0 && (
          <details>
            <summary>Photo credits</summary>
            <ul>
              {photos.map((p) => (
                <li key={p.src}>
                  <a href={p.sourceUrl} target="_blank" rel="noreferrer">{p.title}</a> by {p.author},{' '}
                  <a href={p.licenseUrl} target="_blank" rel="noreferrer">{p.license}</a>, via Wikimedia Commons. Resized and cropped.
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </footer>
  );
}
