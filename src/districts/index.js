/**
 * Districts are data. Draw the streets as text:
 *   +  junction     - |  street     S  start     E  exit     (space)  solid block
 * Junctions sit on even columns and rows, streets on odd ones.
 *
 * police.blockers  how many units may cut off predicted routes (the rest chase)
 * police.hold      blockers park across the junction instead of joining the chase
 * tigers.units / afterDrops   how many Tigers, and how many drops before they turn up
 * hunt             marks the police chapter, which plays by sim/hunt.js: seconds on the clock,
 *                  seconds lost per drop Echo takes, helper units, Echo's top speed, damage per unit of impact speed
 * police.flank     blockers avoid the player's own street, so they arrive from the side
 */
export const DISTRICTS = [
  {
    id: 'strip', solid: 'building', road: 200, block: [230, 230],
    target: 14000, startHeat: 1, traffic: 4, accent: '#ff3fb4',
    police: { units: 1, perHeat: 1, blockers: 1, hold: false, flank: false },
    map: [
      '+-+-+-+-+-+-E',
      '| | | | | | |',
      '+-+-+-+-+-+-+',
      '| | |   | | |',
      '+-+-+-+-+-+-+',
      '| | | | | | |',
      '+-+-+-+-+-+-+',
      '| |   | | | |',
      'S-+-+-+-+-+-+'
    ]
  },
  {
    id: 'docks', solid: 'container', road: 190, block: [250, 220],
    target: 18000, startHeat: 2, traffic: 0, accent: '#ffb347',
    police: { units: 2, perHeat: 1, blockers: 2, hold: true, flank: false },
    tigers: { units: 2, afterDrops: 2 },
    map: [
      '+-+-+-+ +-+-+',
      '|   | | |   |',
      '+-+ +-+-+ +-+',
      '| |   | | | |',
      '+ +-+-+ +-+ +',
      '|   | |   | |',
      'S-+-+ +-+-+-E',
      '| |   | |   |',
      '+-+-+-+-+ +-+'
    ]
  },
  {
    id: 'oldtown', solid: 'building', road: 150, block: [170, 160],
    target: 18000, startHeat: 2, traffic: 7, accent: '#38e1ff',
    police: { units: 1, perHeat: 1, blockers: 2, hold: false, flank: true },
    tigers: { units: 1, afterDrops: 0 },
    map: [
      '+-+-+ +-+-+-+-E',
      '| | | | | | | |',
      '+ +-+-+ +-+ +-+',
      '| | |   | | | |',
      '+-+ +-+-+-+-+ +',
      '| | | | |   | |',
      '+-+-+ +-+-+-+-+',
      '|   | | | | | |',
      '+-+-+-+ +-+ +-+',
      '| | |   | | | |',
      '+ +-+-+-+ +-+-+',
      '| | | | | | | |',
      'S-+ +-+-+-+ +-+'
    ]
  },
  {
    id: 'echo', solid: 'building', road: 185, block: [230, 210],
    traffic: 0, accent: '#38e1ff',
    police: { units: 2, perHeat: 0, blockers: 1, hold: false, flank: false },
    hunt: { time: 100, dropCost: 5, units: 2, echoSpeed: 500, damage: 0.05 },
    map: [
      '+-+-+-+-+-+-+',
      '| |   | |   |',
      '+-+-+-+-+-+-+',
      '|   | | | | |',
      '+-+-+-+-+-+-+',
      '| | |   |   |',
      '+-+-+-+-+-+-+',
      '|   | | | | |',
      'S-+-+-+-+-+-E'
    ]
  },
  {
    id: 'causeway', solid: 'water', road: 170, block: [260, 260],
    target: 18000, startHeat: 3, traffic: 0, accent: '#8f7bff',
    police: { units: 2, perHeat: 1, blockers: 4, hold: true, flank: true },
    tigers: { units: 2, afterDrops: 2 },
    map: [
      '+-+-+-+ +-+-+ +-+-+-+-+',
      '| |   | |   | |   |   |',
      'S-+-+-+-+-+-+-+-+-+-+-E',
      '|   | |   | |   | |   |',
      '+-+-+ +-+-+-+-+ +-+-+-+'
    ]
  }
];

/** The districts where the player is the one being chased. */
export const HEISTS = DISTRICTS.filter((d) => !d.hunt);
