// The parts of the weather icons, as path data on a 24x24 grid. No masks or clip
// paths: what lies behind a cloud is cut to length, so any renderer can draw it.
import type { Circle, Line, Point, Segment } from "./icon.geometry.ts";

import {
  arcBetween,
  draw,
  format,
  getDistance,
  intersect,
  pointAt,
  polar,
  slice,
  TURN,
} from "./icon.geometry.ts";

export interface Cloud {
  base: number;
  left: Circle;
  right: Circle;
  top: Circle;
}

/** The line width of everything without a width of its own. */
export const STROKE = 1.75;
/** For snowflakes: at the full width, their six arms close up into a blob. */
export const FLAKE_STROKE = 1.3;
/** For drops, which are filled: it only rounds their tip. */
export const DROP_STROKE = 0.6;
/** The diameters of the two sizes of pellets. */
export const HAIL_STROKE = 2.6;
export const GRAIN_STROKE = 1.8;

/** Between centre lines, where one part passes behind another. */
const GAP = STROKE + 1.1;
/** How far rain moves to the left for each unit that it falls. */
const SLANT = 0.36;

export function bar(start: number, end: number, y: number): string {
  return `M${format(start, y)}H${format(end)}`;
}

export function bolt(x: number, y: number): string {
  return `M${format(x, y)}l-2.6 4.4h3.8l-2.6 4.4`;
}

/** Three round lobes on a flat base. x is the left edge. */
export function cloud(x: number, base: number, width: number): Cloud {
  const scale = width / 18;
  const lobe = (right: number, up: number, radius: number): Circle => ({
    center: [x + right * scale, base - up * scale],
    radius: radius * scale,
  });

  return {
    base,
    left: lobe(3.9, 3.9, 3.9),
    right: lobe(14.2, 3.8, 3.8),
    top: lobe(8.6, 6.6, 5),
  };
}

export function drawCloud(shape: Cloud, opening?: [number, number]): string {
  return draw(outline(shape, opening), !opening);
}

export function drawCloudBehind(shape: Cloud, front: Cloud): string {
  return draw(cutBehind(outline(shape), front));
}

/** A point above a round belly. x and y are the centre of the belly. */
export function drop(x: number, y: number): string {
  const radius = 1.05;
  const tip = 2.5;
  const angle = Math.acos(radius / tip);
  const right = radius * Math.sin(angle);
  const up = radius * Math.cos(angle);

  return `M${format(x, y - tip)}L${format(x + right, y - up)}A${format(radius, radius)} 0 1 1 ${format(x - right, y - up)}Z`;
}

export function flake(x: number, y: number): string {
  const radius = 2.2;

  return [0, 1, 2]
    .map((arm) => {
      const angle = Math.PI / 2 + (arm * Math.PI) / 3;
      const start = polar([x, y], radius, angle);
      const end = polar([x, y], -radius, angle);
      return `M${format(...start)}L${format(...end)}`;
    })
    .join("");
}

/** A disc with a bite out of its upper right. */
export function moon(center: Point, radius: number, front?: Cloud): string {
  const disc: Circle = { center, radius };
  const bite: Circle = {
    center: [center[0] + radius * 0.56, center[1] - radius * 0.5],
    radius: radius * 0.76,
  };
  const [top, bottom] = intersect(disc, bite);
  const outer = arcBetween(disc, bottom, top);
  const inner = arcBetween(bite, bottom, top);
  const crescent = [outer, { ...inner, from: inner.to, to: inner.from }];

  return front ? draw(cutBehind(crescent, front)) : draw(crescent, true);
}

/** Hail or a snow grain: a line so short that only its round ends show. */
export function pellet(x: number, y: number): string {
  return `M${format(x, y)}h.01`;
}

/** A streak that is broken in two. */
export function shower(x: number, y: number): string {
  return streak(x, y, 1.1) + streak(x - 3.9 * SLANT, y + 3.9, 1.1);
}

export function streak(x: number, y: number, length: number): string {
  return `M${format(x, y)}L${format(x - length * SLANT, y + length)}`;
}

/** The rays run between two distances from the centre. */
export function sun(
  center: Point,
  radius: number,
  [near, far]: [number, number],
  front?: Cloud,
): string {
  // The circle starts at its lower left, which is the part that a cloud hides.
  const from = Math.PI * 0.75;
  const disc: Segment[] = [
    { center, from, kind: "arc", radius, to: from + TURN },
  ];
  const rays = Array.from({ length: 8 }, (_, index): Line => {
    const angle = (index * TURN) / 8;
    return {
      from: polar(center, near, angle),
      kind: "line",
      to: polar(center, far, angle),
    };
  });

  if (!front) {
    return draw([...disc, ...rays]);
  }
  return draw([
    ...cutBehind(disc, front),
    // A shortened ray looks like a mistake, so a ray is drawn whole or not at all.
    ...rays.filter((ray) => isClear(ray.from, front) && isClear(ray.to, front)),
  ]);
}

/** What is left of a shape that passes behind a cloud. */
function cutBehind(segments: Segment[], front: Cloud): Segment[] {
  const steps = 400;

  return segments
    .flatMap((segment) => {
      const isVisible = (fraction: number) =>
        isClear(pointAt(segment, fraction), front);
      // Halves the step in which the segment appears or disappears.
      const findEdge = (step: number) => {
        let before = (step - 1) / steps;
        let after = step / steps;
        for (let i = 0; i < 30; i++) {
          const middle = (before + after) / 2;
          if (isVisible(middle) === isVisible(step / steps)) {
            after = middle;
          } else {
            before = middle;
          }
        }
        return after;
      };

      const visible: Segment[] = [];
      let start = isVisible(0) ? 0 : undefined;
      for (let step = 1; step <= steps; step++) {
        if (isVisible(step / steps)) {
          start ??= findEdge(step);
        } else if (start !== undefined) {
          visible.push(slice(segment, start, findEdge(step)));
          start = undefined;
        }
      }
      if (start !== undefined) {
        visible.push(slice(segment, start, 1));
      }
      return visible;
    })
    .filter(
      // Leaves out specks.
      (segment) =>
        getDistance(pointAt(segment, 0), pointAt(segment, 0.5)) > 0.35,
    );
}

/** Whether a point is far enough outside the cloud to be seen. */
function isClear([x, y]: Point, { base, left, right, top }: Cloud): boolean {
  const toLobes = [left, top, right].map(
    ({ center, radius }) => getDistance(center, [x, y]) - radius,
  );
  // The box between the outer lobes, down to the base.
  const toBox = Math.hypot(
    Math.max(left.center[0] - x, 0, x - right.center[0]),
    Math.max(left.center[1] - y, 0, y - base),
  );
  return Math.min(...toLobes, toBox) >= GAP;
}

/** With an opening, the base has a gap between two x positions, for a bolt. */
function outline(
  { base, left, right, top }: Cloud,
  opening?: [number, number],
): Segment[] {
  const start: Point = [left.center[0], base];
  const end: Point = [right.center[0], base];
  const [leftDip] = intersect(left, top);
  const [rightDip] = intersect(top, right);
  const lobes = [
    arcBetween(left, start, leftDip),
    arcBetween(top, leftDip, rightDip),
    arcBetween(right, rightDip, end),
  ];

  if (!opening) {
    return [...lobes, { from: end, kind: "line", to: start }];
  }
  return [
    { from: [opening[0], base], kind: "line", to: start },
    ...lobes,
    { from: end, kind: "line", to: [opening[1], base] },
  ];
}
