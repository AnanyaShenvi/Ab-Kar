type Trip = {
  uid: string;
  area: string;
  time: number;
  bags: number;
  km: number;
  started?: boolean;
  domain?: string | null;
  women?: boolean;
  woman?: boolean;
};
export function compatible(
  group: Trip[],
  now: number,
  distances: { from: string; to: string; km: number }[],
  blocked: { sender: string; target: string }[],
) {
  if (
    group.length < 2 ||
    group.length > 3 ||
    group.some(
      (t) =>
        t.started || t.domain !== group[0].domain || t.time < now - 7200000,
    )
  )
    return false;
  if (
    group.reduce((s, t) => s + t.bags, 0) > 4 ||
    (group.some((t) => t.women) && group.some((t) => !t.woman))
  )
    return false;
  const ids = group.map((x) => x.uid),
    times = group.map((x) => x.time);
  if (
    blocked.some((x) => ids.includes(x.sender) && ids.includes(x.target)) ||
    Math.max(...times) - Math.min(...times) > 2700000
  )
    return false;
  function path(left: Trip[], prev = "", km = 0): boolean {
    return (
      !left.length ||
      left.some((t) => {
        const leg = !prev
          ? t.km
          : prev === t.area
            ? 0
            : distances.find((x) => x.from === prev && x.to === t.area)?.km;
        return (
          leg !== undefined &&
          km + leg <= t.km + 5 &&
          path(
            left.filter((x) => x !== t),
            t.area,
            km + leg,
          )
        );
      })
    );
  }
  return path(group);
}
