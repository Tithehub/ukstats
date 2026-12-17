// Shape of the baked OpenStreetMap scene file (scripts/build-london.py). All lengths are decimetres.
export type RawBuilding = [ring: number[], h: number, minH: number, roof: number, roofH: number, wall: number, roofCol: number, kind: number];
export interface RawBridge {
  name: string;
  hand: boolean;
  ring: number[];
  axis: [number, number, number, number];
  width: number;
  piers: number[];
}
export interface LondonData {
  source: string;
  buildings: RawBuilding[];
  land: number[][];
  roads: [half: number, bridge: number, major: number, pts: number[]][];
  bridges: RawBridge[];
  parks: number[][];
  trees: number[];
  river: number[];
  frame: [number, number, number, number];
  westminsterBridge: [number, number, number, number];
}

export function isLondonData(v: unknown): v is LondonData {
  const d = v as Partial<LondonData> | null;
  return !!d && Array.isArray(d.buildings) && d.buildings.length > 1000 && Array.isArray(d.land) && Array.isArray(d.westminsterBridge);
}
