import { useEffect, useState } from 'react';
import { SiteHeader, type Route } from './components/site/SiteHeader';
import { SiteFooter } from './components/site/SiteFooter';
import { Landing } from './pages/Landing';
import { Calculator } from './pages/Calculator';
import { DEFAULT_STATE, loadState, saveState, type AppState } from './lib/state';
import { buildStartState } from './lib/startState';

const routeFromHash = (): Route => (window.location.hash === '#compare' ? 'compare' : 'home');

export default function App() {
  const [route, setRoute] = useState<Route>(routeFromHash);
  const [state, setState] = useState<AppState>(loadState);
  const [pendingScroll, setPendingScroll] = useState<string | null>(null);

  useEffect(() => saveState(state), [state]);
  useEffect(() => {
    const onHash = () => setRoute(routeFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  useEffect(() => {
    if (route === 'home' && pendingScroll) {
      document.getElementById(pendingScroll)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setPendingScroll(null);
    }
  }, [route, pendingScroll]);

  const go = (r: Route) => {
    if (r === 'compare') window.location.hash = 'compare';
    else history.pushState(null, '', window.location.pathname + window.location.search);
    setRoute(r);
    window.scrollTo({ top: 0 });
  };
  const scrollTo = (id: string) => {
    if (route !== 'home') go('home');
    setPendingScroll(id);
    if (route === 'home') document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <>
      <SiteHeader route={route} go={go} scrollTo={scrollTo} />
      {route === 'home' ? (
        <Landing
          onStart={(currentId, hub, picks) => {
            setState(buildStartState(currentId, hub, picks));
            go('compare');
          }}
          onExample={() => {
            setState(DEFAULT_STATE);
            go('compare');
          }}
        />
      ) : (
        <Calculator state={state} setState={setState} />
      )}
      <SiteFooter go={go} scrollTo={scrollTo} />
    </>
  );
}
