import { createContext, useContext } from 'react';
import { baselineWords } from './reasons';

/** How the comparison baseline is named across the app: "where you live now" or "your starting point". */
export const BaselineContext = createContext(baselineWords(undefined));
export const useBaseline = () => useContext(BaselineContext);
