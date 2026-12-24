// Replace with a provider returning the updated arrival timestamp.
export type ArrivalLookup = (
  flight: string,
  scheduled: number,
) => Promise<number | null>;
export const lookupArrival: ArrivalLookup = async () => null;
