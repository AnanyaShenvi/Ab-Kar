export function split(amount: number, km: number[]) {
  const sum = km.reduce((a, b) => a + b);
  const exact = km.map((x) => (amount * x) / sum);
  const shares = exact.map(Math.floor);
  const order = exact
    .map((x, i) => ({ i, f: x - shares[i] }))
    .sort((a, b) => b.f - a.f);
  const remainder = amount - shares.reduce((a, b) => a + b);
  for (let i = 0; i < remainder;) shares[order[i++].i]++;
  return shares;
}
