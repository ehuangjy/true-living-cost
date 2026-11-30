export const usd = (n: number) => `$${Math.round(Math.abs(n)).toLocaleString('en-US')}`;
export const usdSigned = (n: number) => `${n > 0.5 ? '+' : n < -0.5 ? '−' : ''}${usd(n)}`;
export const compactUsd = (n: number) =>
  Math.abs(n) >= 10000 ? `$${(Math.abs(n) / 1000).toFixed(Math.abs(n) >= 100000 ? 0 : 1)}K` : usd(n);
export const hours = (n: number) => `${Math.round(n)} hr`;
