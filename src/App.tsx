import { useEffect, useState } from 'react';
import { SiteHeader, type Route } from './components/site/SiteHeader';
import { SiteFooter } from './components/site/SiteFooter';
import { Landing } from './pages/Landing';
import { GuidedStart } from './pages/GuidedStart';
import { Calculator } from './pages/Calculator';
import { Breakdown } from './pages/Breakdown';
import { DEFAULT_STATE, loadState, saveState, type AppState } from './lib/state';
import type { Answers } from './lib/profile';

const ROUTES: Route[] = ['start', 'compare', 'breakdown'];
const routeFromHash = (): Route => ROUTES.find((r) => window.location.hash === `#${r}`) ?? 'home';

export default function App() {
  const [route, setRoute] = useState<Route>(routeFromHash);
  const [state, setState] = useState<AppState>(loadState);
  const [startWith, setStartWith] = useState<Answers>({ goals: [] });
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
    if (r === 'home') history.pushState(null, '', window.location.pathname + window.location.search);
    else window.location.hash = r;
    setRoute(r);
    window.scrollTo({ top: 0 });
  };
  const scrollTo = (id: string) => {
    if (route !== 'home') go('home');
    setPendingScroll(id);
    if (route === 'home') document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const startGuided = (answers: Answers = { goals: [] }) => {
    setStartWith(answers);
    go('start');
  };

  return (
    <>
      <SiteHeader route={route} go={go} scrollTo={scrollTo} onPrimary={() => (state.profile ? go('compare') : startGuided())} />
      {route === 'home' && (
        <Landing
          onStart={startGuided}
          onOpenCalculator={() => go('compare')}
          onExample={() => {
            setState(DEFAULT_STATE);
            go('compare');
          }}
        />
      )}
      {route === 'start' && (
        <GuidedStart
          key={JSON.stringify(startWith)}
          initial={startWith}
          onFinish={(s) => {
            setState(s);
            go('compare');
          }}
          onSkip={() => go('compare')}
        />
      )}
      {route === 'compare' && <Calculator state={state} setState={setState} onPersonalize={() => startGuided()} onBreakdown={() => go('breakdown')} />}
      {route === 'breakdown' && <Breakdown state={state} onBack={() => go('compare')} />}
      <SiteFooter go={go} scrollTo={scrollTo} />
    </>
  );
}
