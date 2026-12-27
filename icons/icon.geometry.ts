// Points, lines and arcs. y points down and angles are in radians.

export interface Arc {
  center: Point;
  from: number;
  kind: "arc";
  radius: number;
  to: number;
}

export interface Circle {
  center: Point;
  radius: number;
}

export interface Line {
  from: Point;
  kind: "line";
  to: Point;
}

export type Point = [number, number];

export type Segment = Arc | Line;

export const TURN = Math.PI * 2;

/** Clockwise on screen, from one point of the circle to another. */
export function arcBetween(
  { center, radius }: Circle,
  start: Point,
  end: Point,
): Arc {
  const from = getAngle(center, start);
  let to = getAngle(center, end);
  while (to <= from) {
    to += TURN;
  }
  return { center, from, kind: "arc", radius, to };
}

/** Path data. Segments that touch are joined. */
export function draw(segments: Segment[], isClosed = false): string {
  let path = "";
  let last: Point | undefined;

  for (const segment of segments) {
    const start = pointAt(segment, 0);
    const end = pointAt(segment, 1);

    if (!last || getDistance(last, start) > 0.01) {
      path += `M${format(...start)}`;
    }
    path += segment.kind === "line" ? `L${format(...end)}` : drawArc(segment);
    last = end;
  }

  return isClosed ? `${path}Z` : path;
}

/** Coordinates for path data, rounded to two decimals. */
export function format(...values: number[]): string {
  return values.map((value) => Math.round(value * 100) / 100 + 0).join(" ");
}

export function getDistance(a: Point, b: Point): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

/** The two points where circles cross. */
export function intersect(a: Circle, b: Circle): [Point, Point] {
  const distance = getDistance(a.center, b.center);
  const along = (a.radius ** 2 - b.radius ** 2 + distance ** 2) / 2 / distance;
  const aside = Math.sqrt(a.radius ** 2 - along ** 2);
  const x = (b.center[0] - a.center[0]) / distance;
  const y = (b.center[1] - a.center[1]) / distance;
  const middle: Point = [a.center[0] + along * x, a.center[1] + along * y];

  return [
    [middle[0] + aside * y, middle[1] - aside * x],
    [middle[0] - aside * y, middle[1] + aside * x],
  ];
}

/** The point at a fraction of the way along a segment. */
export function pointAt(segment: Segment, fraction: number): Point {
  if (segment.kind === "arc") {
    const { center, from, radius, to } = segment;
    return polar(center, radius, from + (to - from) * fraction);
  }
  const { from, to } = segment;
  return [
    from[0] + (to[0] - from[0]) * fraction,
    from[1] + (to[1] - from[1]) * fraction,
  ];
}

export function polar(center: Point, radius: number, angle: number): Point {
  return [
    center[0] + radius * Math.cos(angle),
    center[1] + radius * Math.sin(angle),
  ];
}

/** The part of a segment between two fractions. */
export function slice(segment: Segment, start: number, end: number): Segment {
  if (segment.kind === "line") {
    return {
      from: pointAt(segment, start),
      kind: "line",
      to: pointAt(segment, end),
    };
  }
  const span = segment.to - segment.from;
  return {
    ...segment,
    from: segment.from + span * start,
    to: segment.from + span * end,
  };
}

function drawArc(arc: Arc): string {
  const span = arc.to - arc.from;
  const radii = format(arc.radius, arc.radius);
  const end = format(...pointAt(arc, 1));

  // An arc cannot end where it starts, so a full circle takes two.
  if (Math.abs(span) > TURN - 0.01) {
    const middle = format(...pointAt(arc, 0.5));
    return `A${radii} 0 0 1 ${middle}A${radii} 0 0 1 ${end}Z`;
  }

  const isLarge = Math.abs(span) > Math.PI ? 1 : 0;
  const isClockwise = span > 0 ? 1 : 0;
  return `A${radii} 0 ${isLarge} ${isClockwise} ${end}`;
}

function getAngle(center: Point, point: Point): number {
  return Math.atan2(point[1] - center[1], point[0] - center[0]);
}
