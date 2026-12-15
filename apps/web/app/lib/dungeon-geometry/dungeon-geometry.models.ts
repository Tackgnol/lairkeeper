export type Side = 'top' | 'right' | 'bottom' | 'left';

export interface Vec {
  x: number;
  y: number;
}

/** A room as the geometry needs it: top-left position in map space, tilt in degrees. */
export interface RoomBox {
  id: string;
  x: number;
  y: number;
  tilt: number;
}

/** A corridor as the geometry needs it. */
export interface CorridorLink {
  id: string;
  source: string;
  target: string;
}

/** A doorway in a room's own (unrotated) frame, for drawing the wall gap. */
export interface Doorway {
  corridorId: string;
  side: Side;
  along: number;
  local: Vec;
}

/** One end of a corridor in map space. */
export interface CorridorEnd {
  point: Vec;
  normal: Vec;
  along: Vec;
}

export interface CorridorGeometry {
  corridorId: string;
  a: CorridorEnd;
  b: CorridorEnd;
  straight: boolean;
}

export interface MapGeometry {
  doorwaysByRoom: Record<string, Doorway[]>;
  corridors: Record<string, CorridorGeometry>;
}

export interface CorridorShape {
  centre: string;
  left: [number, number][];
  right: [number, number][];
  floor: [number, number][];
}
