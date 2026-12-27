import * as p from "./icon.parts.ts";

/** Path data, by how it is drawn. */
export interface IconLayers {
  drops?: string[];
  flakes?: string[];
  grains?: string[];
  hail?: string[];
  lines: string[];
}

export type IconTime = "day" | "night";

// In dry weather the cloud is large and low. Otherwise it is higher, to leave room
// for what falls from it.
const dryCloud = p.cloud(1.6, 20.6, 17.4);
const wetCloud = p.cloud(1.6, 14.8, 15.6);
const smallCloud = p.cloud(1.4, 21.6, 12);
const overcastFront = p.cloud(1.6, 20.6, 16);
const overcastRear = p.cloud(8.2, 14.6, 14.4);

const wet = (
  time: IconTime,
  lines: string[],
  layers: Omit<IconLayers, "lines"> = {},
  opening?: [number, number],
): IconLayers => ({
  ...layers,
  lines: [
    time === "day"
      ? p.sun([16.4, 7.6], 3.2, [5.3, 6.4], wetCloud)
      : p.moon([17.6, 5.9], 4.5, wetCloud),
    p.drawCloud(wetCloud, opening),
    ...lines,
  ],
});

// The number of marks tells light from heavy. Drops and flakes count one, two,
// three. A lone streak looks like a stick, so rain and showers count two, three, four.
const drops = (...xs: number[]) => xs.map((x) => p.drop(x, 20.8));
const streaks = (...xs: number[]) => xs.map((x) => p.streak(x, 18.2, 4.4));
const showers = (...xs: number[]) => xs.map((x) => p.shower(x, 18));
// One flake on the right means that whatever falls is freezing.
const ice = [p.flake(14.4, 20.4)];

/** By weather code, with two digits. */
export const recipes = new Map<string, (time: IconTime) => IconLayers>([
  [
    "00",
    (time) => ({
      lines: [
        time === "day"
          ? p.sun([12, 12], 4.4, [7.6, 9.9])
          : p.moon([11.6, 12.4], 9),
      ],
    }),
  ],
  [
    "01",
    (time) => ({
      lines: [
        time === "day"
          ? p.sun([13.8, 10], 4.2, [7, 8.9], smallCloud)
          : p.moon([13.4, 10.6], 8.4, smallCloud),
        p.drawCloud(smallCloud),
      ],
    }),
  ],
  [
    "02",
    (time) => ({
      lines: [
        time === "day"
          ? p.sun([15.7, 9], 3.6, [5.9, 7.2], dryCloud)
          : p.moon([17, 8], 5.2, dryCloud),
        p.drawCloud(dryCloud),
      ],
    }),
  ],
  [
    "03",
    (time) => ({
      lines: [
        p.drawCloud(overcastFront),
        p.drawCloudBehind(overcastRear, overcastFront),
        ...(time === "night" ? [p.moon([4.8, 5.6], 2.9)] : []),
      ],
    }),
  ],
  ["45", (time) => wet(time, [p.bar(2.8, 14, 18.4), p.bar(6.4, 18, 22)])],
  [
    "48",
    (time) =>
      wet(time, [p.bar(2.8, 9.2, 18.4), p.bar(5, 9.2, 22)], { flakes: ice }),
  ],
  ["51", (time) => wet(time, [], { drops: drops(9.4) })],
  ["53", (time) => wet(time, [], { drops: drops(7, 11.8) })],
  ["55", (time) => wet(time, [], { drops: drops(4.8, 9.4, 14) })],
  ["56", (time) => wet(time, [], { drops: drops(8.6), flakes: ice })],
  ["57", (time) => wet(time, [], { drops: drops(4.4, 8.8), flakes: ice })],
  ["61", (time) => wet(time, streaks(7.9, 12.5))],
  ["63", (time) => wet(time, streaks(6.2, 10.4, 14.6))],
  ["65", (time) => wet(time, streaks(5, 8.6, 12.2, 15.8))],
  ["66", (time) => wet(time, streaks(5.6, 9.4), { flakes: ice })],
  [
    "67",
    (time) =>
      wet(time, streaks(4.2, 7.5, 10.8), { flakes: [p.flake(15.4, 20.4)] }),
  ],
  ["71", (time) => wet(time, [], { flakes: [p.flake(9.4, 20.4)] })],
  [
    "73",
    (time) =>
      wet(time, [], { flakes: [p.flake(6.4, 20.4), p.flake(12.4, 20.4)] }),
  ],
  [
    "75",
    (time) =>
      wet(time, [], {
        flakes: [p.flake(3.8, 19.7), p.flake(9.4, 21), p.flake(15, 19.7)],
      }),
  ],
  [
    "77",
    (time) =>
      wet(time, [], {
        flakes: [p.flake(5.4, 20.4)],
        grains: [
          p.pellet(10.8, 18.6),
          p.pellet(14.8, 19.2),
          p.pellet(12.2, 22),
        ],
      }),
  ],
  ["80", (time) => wet(time, showers(7.9, 12.5))],
  ["81", (time) => wet(time, showers(6.2, 10.4, 14.6))],
  ["82", (time) => wet(time, showers(5, 8.6, 12.2, 15.8))],
  ["85", (time) => wet(time, showers(5.6, 9.4), { flakes: ice })],
  [
    "86",
    (time) =>
      wet(time, showers(10.2), {
        flakes: [p.flake(4.2, 20.4), p.flake(14.8, 20.4)],
      }),
  ],
  ["95", (time) => wet(time, [p.bolt(10.6, 13.6)], {}, [7.6, 12.4])],
  // With hail the bolt moves left, and the stones fall from the cloud beside it.
  [
    "96",
    (time) =>
      wet(
        time,
        [p.bolt(7.4, 13.6)],
        { hail: [p.pellet(12.8, 18.4), p.pellet(15.4, 21.4)] },
        [4.4, 9.2],
      ),
  ],
  [
    "99",
    (time) =>
      wet(
        time,
        [p.bolt(7.4, 13.6)],
        {
          hail: [
            p.pellet(12.2, 18.2),
            p.pellet(16, 18.8),
            p.pellet(13.4, 21.8),
          ],
        },
        [4.4, 9.2],
      ),
  ],
]);
