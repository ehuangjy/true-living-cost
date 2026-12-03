/**
 * Neighborhood character, for the neighborhood pages and lifestyle matching.
 *
 * The 1–5 ratings and one-line descriptions are editorial: our own judgment of each area,
 * not measured data, and they're labeled that way wherever they appear.
 *
 * lateNightHome is an estimate of what it costs to get home from Midtown after midnight:
 * the fare where the subway, PATH or Staten Island Ferry runs all night, otherwise a
 * typical rideshare (or the late train where one still runs).
 */
export type Like = 'nightlife' | 'dining' | 'parks' | 'culture' | 'quiet';

export const LIKE_LABEL: Record<Like, string> = {
  nightlife: 'Nightlife',
  dining: 'Restaurants & cafés',
  parks: 'Parks & outdoors',
  culture: 'Arts & culture',
  quiet: 'Quiet streets',
};

export interface Lifestyle {
  ratings: Record<Like, 1 | 2 | 3 | 4 | 5>;
  lateNightHome: number;
  /** How you get home late, in a few words. */
  lateNightHow: string;
  blurb: string;
}

const r = (nightlife: number, dining: number, parks: number, culture: number, quiet: number) =>
  ({ nightlife, dining, parks, culture, quiet }) as Lifestyle['ratings'];

export const LIFESTYLE: Record<string, Lifestyle> = {
  ues: { ratings: r(2, 4, 5, 5, 4), lateNightHome: 3, lateNightHow: 'Subway, all night', blurb: 'Pre-war blocks between Central Park and the East River, with Museum Mile on the doorstep.' },
  uws: { ratings: r(2, 4, 5, 4, 4), lateNightHome: 3, lateNightHow: 'Subway, all night', blurb: 'Brownstones and grand pre-war buildings between Central Park and Riverside Park.' },
  midtown: { ratings: r(5, 5, 2, 5, 1), lateNightHome: 3, lateNightHow: 'Subway, or walk', blurb: 'Restaurant Row, Broadway theaters and late nights. Busy at every hour.' },
  fidi: { ratings: r(3, 3, 3, 3, 3), lateNightHome: 3, lateNightHow: 'Subway, all night', blurb: 'Glass towers and cobbled lanes. Quiet in the evenings, with waterfront parks nearby.' },
  wburg: { ratings: r(5, 5, 3, 4, 2), lateNightHome: 3, lateNightHow: 'Subway, all night', blurb: 'Bars, music venues and restaurants, one stop from Manhattan on the L.' },
  pslope: { ratings: r(3, 4, 5, 4, 4), lateNightHome: 3, lateNightHow: 'Subway, all night', blurb: 'Tree-lined brownstone blocks beside Prospect Park. Family-friendly and walkable.' },
  bushwick: { ratings: r(5, 4, 2, 4, 2), lateNightHome: 3, lateNightHow: 'Subway, all night', blurb: 'Warehouse venues, street art and a younger crowd. Lively most nights.' },
  bayridge: { ratings: r(3, 4, 4, 2, 4), lateNightHome: 3, lateNightHow: 'Subway, all night', blurb: 'A neighborhood feel and a waterfront promenade at the end of the R line.' },
  astoria: { ratings: r(4, 5, 4, 3, 3), lateNightHome: 3, lateNightHow: 'Subway, all night', blurb: 'Beer gardens, Greek tavernas and Astoria Park on the East River.' },
  lic: { ratings: r(3, 4, 4, 4, 3), lateNightHome: 3, lateNightHow: 'Subway, all night', blurb: 'Waterfront towers, MoMA PS1 and Gantry Plaza, minutes from Midtown.' },
  jheights: { ratings: r(3, 5, 2, 3, 2), lateNightHome: 3, lateNightHow: 'Subway, all night', blurb: 'One of the city’s great food neighborhoods, with garden co-ops around a busy hub.' },
  flushing: { ratings: r(3, 5, 4, 3, 2), lateNightHome: 3, lateNightHow: 'Subway, all night', blurb: 'A food destination with busy shopping streets and Flushing Meadows next door.' },
  riverdale: { ratings: r(1, 2, 5, 2, 5), lateNightHome: 3, lateNightHow: 'Subway, all night', blurb: 'Leafy, hilly and quiet, with Hudson views and big parks.' },
  stgeorge: { ratings: r(2, 2, 3, 3, 4), lateNightHome: 3, lateNightHow: 'Ferry and subway, all night', blurb: 'The ferry-terminal neighborhood, looking across the harbor at Manhattan.' },
  jc: { ratings: r(4, 4, 3, 3, 3), lateNightHome: 3, lateNightHow: 'PATH, all night', blurb: 'Waterfront towers and brownstone pockets, one PATH stop from Manhattan.' },
  hoboken: { ratings: r(4, 4, 4, 2, 3), lateNightHome: 3, lateNightHow: 'PATH, all night', blurb: 'A square mile of bars and brownstones along the Hudson waterfront.' },
  newark: { ratings: r(3, 5, 3, 3, 2), lateNightHome: 3, lateNightHow: 'PATH, all night', blurb: 'Portuguese and Brazilian restaurants in the Ironbound, with PATH trains around the clock.' },
  weehawken: { ratings: r(1, 2, 3, 1, 5), lateNightHome: 35, lateNightHow: 'Rideshare after the last bus', blurb: 'Quiet clifftop streets with some of the best Manhattan skyline views.' },
  fortlee: { ratings: r(1, 3, 4, 2, 4), lateNightHome: 40, lateNightHow: 'Rideshare after the last bus', blurb: 'High-rises on the Palisades by the George Washington Bridge, known for Korean food.' },
  montclair: { ratings: r(2, 4, 4, 4, 5), lateNightHome: 75, lateNightHow: 'Rideshare after the last train', blurb: 'A leafy suburb with a lively downtown, an art museum and theaters.' },
  yonkers: { ratings: r(1, 2, 3, 2, 4), lateNightHome: 15, lateNightHow: 'Late Metro-North train', blurb: 'A Hudson riverfront city just north of the Bronx, with trains to Grand Central.' },
  newro: { ratings: r(2, 3, 3, 2, 4), lateNightHome: 18, lateNightHow: 'Late Metro-North train', blurb: 'Downtown towers near the station, with Long Island Sound beaches and parks.' },
};

/** Average rating across the things someone said they want nearby (3 when they named none). */
export function lifestyleMatch(areaId: string, likes: Like[]): number {
  const l = LIFESTYLE[areaId];
  if (!l || likes.length === 0) return 3;
  return likes.reduce((s, k) => s + l.ratings[k], 0) / likes.length;
}
