import { useEffect, useState } from 'react';
import { SiteHeader, type Route } from './components/site/SiteHeader';
import { SiteFooter } from './components/site/SiteFooter';
import { Landing } from './pages/Landing';
import { GuidedStart } from './pages/GuidedStart';
import { Calculator } from './pages/Calculator';
import { Breakdown } from './pages/Breakdown';
import { Neighborhood } from './pages/Neighborhood';
import { AREA_BY_ID } from './data/areas';
import { DEFAULT_STATE, MAX_ALTERNATIVES, loadState, newId, saveState, type AppState } from './lib/state';
import type { Answers } from './lib/profile';
import { BaselineContext } from './lib/baselineContext';
import { baselineWords } from './lib/reasons';

const ROUTES: Route[] = ['start', 'compare', 'breakdown'];
/** Neighborhood pages live at #place-<area id>. */
const placeFromHash = () => {
  const id = window.location.hash.startsWith('#place-') ? window.location.hash.slice(7) : '';
  return AREA_BY_ID[id] ? id : null;
};
const routeFromHash = (): Route => (placeFromHash() ? 'place' : ROUTES.find((r) => window.location.hash === `#${r}`) ?? 'home');

export default function App() {
  const [route, setRoute] = useState<Route>(routeFromHash);
  const [placeId, setPlaceId] = useState<string | null>(placeFromHash);
  const [state, setState] = useState<AppState>(loadState);
  const [startWith, setStartWith] = useState<Answers>({ goals: [] });
  const [pendingScroll, setPendingScroll] = useState<string | null>(null);

  useEffect(() => saveState(state), [state]);
  useEffect(() => {
    const onHash = () => {
      setRoute(routeFromHash());
      setPlaceId(placeFromHash());
    };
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
  const openPlace = (id: string) => {
    window.location.hash = `place-${id}`;
    setPlaceId(id);
    setRoute('place');
    window.scrollTo({ top: 0 });
  };
  const addPlace = (id: string) =>
    setState((st) =>
      st.scenarios.some((s) => s.areaId === id) || st.scenarios.filter((s) => !s.isCurrent).length >= MAX_ALTERNATIVES
        ? st
        : { ...st, scenarios: [...st.scenarios, { id: newId(), label: '', areaId: id, isCurrent: false, overrides: {} }] },
    );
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
    <BaselineContext.Provider value={baselineWords(state.profile)}>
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
      {route === 'compare' && <Calculator state={state} setState={setState} onPersonalize={() => startGuided()} onBreakdown={() => go('breakdown')} onOpenPlace={openPlace} />}
      {route === 'breakdown' && <Breakdown state={state} onBack={() => go('compare')} onOpenPlace={openPlace} />}
      {route === 'place' && placeId && <Neighborhood key={placeId} state={state} areaId={placeId} onBack={() => go('compare')} onAdd={addPlace} onOpenPlace={openPlace} />}
      <SiteFooter go={go} scrollTo={scrollTo} />
    </BaselineContext.Provider>
  );
}
