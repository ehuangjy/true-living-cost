export type HubId = 'MID' | 'FIDI' | 'DTBK' | 'LIC' | 'JC' | 'NWK' | 'REMOTE';

export interface WorkHub {
  id: HubId;
  name: string;
  /** Where the job is located, for income-tax sourcing. */
  state: 'NY' | 'NJ' | 'HOME';
  /** Hub is inside the Manhattan Congestion Relief Zone (drivers pay the charge). */
  congestionZone: boolean;
  /** Typical daily garage rate near the hub, for people who drive to work. */
  dailyParking: number;
}

export const HUB_ORDER: Exclude<HubId, 'REMOTE'>[] = ['MID', 'FIDI', 'DTBK', 'LIC', 'JC', 'NWK'];

export const HUBS: Record<HubId, WorkHub> = {
  MID: { id: 'MID', name: 'Midtown Manhattan', state: 'NY', congestionZone: true, dailyParking: 45 },
  FIDI: { id: 'FIDI', name: 'Lower Manhattan / FiDi', state: 'NY', congestionZone: true, dailyParking: 40 },
  DTBK: { id: 'DTBK', name: 'Downtown Brooklyn', state: 'NY', congestionZone: false, dailyParking: 25 },
  LIC: { id: 'LIC', name: 'Long Island City', state: 'NY', congestionZone: false, dailyParking: 20 },
  JC: { id: 'JC', name: 'Jersey City (Exchange Pl.)', state: 'NJ', congestionZone: false, dailyParking: 22 },
  NWK: { id: 'NWK', name: 'Newark (Downtown)', state: 'NJ', congestionZone: false, dailyParking: 15 },
  REMOTE: { id: 'REMOTE', name: 'Fully remote', state: 'HOME', congestionZone: false, dailyParking: 0 },
};
