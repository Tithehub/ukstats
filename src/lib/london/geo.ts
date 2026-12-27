// Local metres around the middle of Westminster Bridge: x = east, z = south (so north is -z), y = up.
export const ORIGIN = { lat: 51.50086, lon: -0.12182 } as const;
const M_LAT = 111_320;
const M_LON = 111_320 * Math.cos((ORIGIN.lat * Math.PI) / 180);

export function toLocal(lat: number, lon: number): [x: number, z: number] {
  return [(lon - ORIGIN.lon) * M_LON, -(lat - ORIGIN.lat) * M_LAT];
}
