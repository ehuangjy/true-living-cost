/**
 * Photos used on the site, all from Wikimedia Commons under free licenses.
 * Files live in public/photos/ (resized and cropped from the originals).
 * Credits are shown in the site footer, as the licenses require.
 */
export interface Photo {
  src: string;
  alt: string;
  title: string;
  author: string;
  license: string;
  licenseUrl: string;
  sourceUrl: string;
}

const base = `${import.meta.env.BASE_URL}photos/`;

const LICENSE_URL: Record<string, string> = {
  'CC0': 'https://creativecommons.org/publicdomain/zero/1.0/',
  'CC BY 2.0': 'https://creativecommons.org/licenses/by/2.0/',
  'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/',
  'CC BY-SA 3.0': 'https://creativecommons.org/licenses/by-sa/3.0/',
  'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/',
};

function photo(key: string, alt: string, title: string, author: string, license: string, commonsFile: string): Photo {
  return { src: `${base}${key}.webp`, alt, title, author, license, licenseUrl: LICENSE_URL[license], sourceUrl: `https://commons.wikimedia.org/wiki/${encodeURI(commonsFile)}` };
}

export const PHOTOS: Record<string, Photo> = {
  hero: photo('hero', 'Midtown Manhattan skyline at night, seen across the Hudson River from Weehawken, New Jersey', 'Midtown Manhattan from Weehawken September 2021 HDR panorama (cropped)', 'King of Hearts', 'CC BY-SA 4.0', 'File:Midtown_Manhattan_from_Weehawken_September_2021_HDR_panorama_(cropped).jpg'),
  story: photo('story', 'A rainbow over the Manhattan skyline at golden hour', 'Golden Rainbow Over Manhattan', 'Jason Kuffer', 'CC BY 2.0', 'File:Golden_Rainbow_Over_Manhattan_-_Flickr_-_Digiart2001_,_jason.kuffer.jpg'),
  jc: photo('jc', 'The Jersey City waterfront at Exchange Place from above, at sunset', 'Jersey City skyline, Exchange Place waterfront at sunset', 'Alfred Twu', 'CC0', 'File:Jersey_City_skyline,_Exchange_Place_waterfront_at_sunset.jpg'),
  hoboken: photo('hoboken', 'A red-brick apartment building on a Hoboken street corner', 'El Dorado Apartments Hoboken November 2021', 'King of Hearts', 'CC BY-SA 4.0', 'File:El_Dorado_Apartments_Hoboken_November_2021.jpg'),
  astoria: photo('astoria', 'An Astoria apartment building under a blue sky', 'Astoria Queens February 2026 007', 'Kidfly182', 'CC BY 4.0', 'File:Astoria_Queens_February_2026_007.jpg'),
  wburg: photo('wburg', 'Brick walk-up buildings on a Williamsburg street', 'Williamsburg Brooklyn April 2025 092', 'Kidfly182', 'CC BY 4.0', 'File:Williamsburg_Brooklyn_April_2025_092.jpg'),
  pslope: photo('pslope', 'A row of brownstone stoops in Park Slope', 'Park Slope Brownstones', 'David Berkowitz', 'CC BY 2.0', 'File:Park_Slope_Brownstones_(2625843478).jpg'),
  lic: photo('lic', 'Long Island City towers and the old gantry piers on the East River', 'Long Island City New York May 2015 panorama 1', 'King of Hearts', 'CC BY-SA 3.0', 'File:Long_Island_City_New_York_May_2015_panorama_1.jpg'),
  uws: photo('uws', 'Brownstone facades on West 96th Street, Upper West Side', '34-42 West 96th Street', 'Beyond My Ken', 'CC BY-SA 4.0', 'File:34-42_West_96th_Street.jpg'),
  montclair: photo('montclair', 'The Tudor-style post office building in Upper Montclair', 'Post Office Building, Upper Montclair, New Jersey', 'Jrogers123', 'CC BY-SA 3.0', 'File:Post_Office_Building,_Upper_Montclair,_New_Jersey.jpg'),
};
