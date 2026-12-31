/**
 * Learns how this player drives.
 *
 * At each junction the choice is modelled as a softmax over the available exits.
 * Each exit gets a few observable features, and the weights are updated online
 * after every real choice (multinomial logistic regression, one SGD step).
 * Nothing here reads the controls: only where the car was seen to go.
 */
const FEATURES = [
  'straight', 'left', 'right', 'uturn',
  'towardDrop', 'towardPolice',
  'pressureStraight', 'pressureLeft', 'pressureRight',
  'repeatTurn'
];
const PRIOR = [1, 0, 0, -1.5, 0, 0, 0, 0, 0, 0];
const RATE = 0.22;
const DECAY = 0.001;

/** Turn taken at `node` when arriving from `from` and leaving to `to` (y axis points down). */
export function turnAt(world, from, node, to) {
  if (from === to) return 'uturn';
  const [a, b, c] = [world.nodes[from], world.nodes[node], world.nodes[to]];
  const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
  return Math.abs(cross) < 1 ? 'straight' : cross > 0 ? 'right' : 'left';
}

const toward = (n, m, p) => {
  if (!p) return 0;
  const ax = m.x - n.x, ay = m.y - n.y, bx = p.x - n.x, by = p.y - n.y;
  return (ax * bx + ay * by) / ((Math.hypot(ax, ay) * Math.hypot(bx, by)) || 1);
};

function features(world, from, node, to, ctx) {
  const turn = turnAt(world, from, node, to);
  const is = (t) => (turn === t ? 1 : 0);
  const p = ctx.pressure ? 1 : 0;
  const [n, m] = [world.nodes[node], world.nodes[to]];
  return [
    is('straight'), is('left'), is('right'), is('uturn'),
    toward(n, m, ctx.goal), toward(n, m, ctx.threat),
    p * is('straight'), p * is('left'), p * is('right'),
    turn === ctx.lastTurn ? 1 : 0
  ];
}

const emptyCounts = () => ({ straight: 0, left: 0, right: 0, uturn: 0 });

export function createPlayerModel(saved = null) {
  const weights = saved?.weights?.length === FEATURES.length ? [...saved.weights] : [...PRIOR];
  const counts = {
    calm: { ...emptyCounts(), ...saved?.counts?.calm },
    pressure: { ...emptyCounts(), ...saved?.counts?.pressure }
  };
  const stats = { decisions: 0, hits: 0, baseline: 0, ...saved?.stats };

  /** Probability of each exit from `node`, most likely first. */
  function predict(world, from, node, ctx) {
    const options = world.nodes[node].links.map((to) => {
      const x = features(world, from, node, to, ctx);
      return { to, x, turn: turnAt(world, from, node, to), z: x.reduce((s, v, i) => s + v * weights[i], 0) };
    });
    const max = Math.max(...options.map((o) => o.z));
    const total = options.reduce((s, o) => s + (o.e = Math.exp(o.z - max)), 0);
    for (const o of options) o.p = o.e / total;
    return options.sort((a, b) => b.p - a.p);
  }

  /** Scores the prediction for a real choice first, then learns from it. */
  function observe(world, { from, node, to, ctx }) {
    const options = predict(world, from, node, ctx);
    if (!options.some((o) => o.to === to)) return null;
    const forced = options.filter((o) => o.turn !== 'uturn').length < 2;
    const hit = options[0].to === to;
    const turn = options.find((o) => o.to === to).turn;

    if (!forced) {
      stats.decisions++;
      if (hit) stats.hits++;
      // Baseline is the old prototype: assume the car keeps going straight, else guess.
      const straight = options.find((o) => o.turn === 'straight');
      const choices = options.filter((o) => o.turn !== 'uturn');
      if (straight) stats.baseline += straight.to === to ? 1 : 0;
      else if (turn !== 'uturn') stats.baseline += 1 / choices.length;
      counts[ctx.pressure ? 'pressure' : 'calm'][turn]++;
      for (let i = 0; i < weights.length; i++) {
        const expected = options.reduce((s, o) => s + o.p * o.x[i], 0);
        const actual = options.find((o) => o.to === to).x[i];
        weights[i] += RATE * (actual - expected) - DECAY * (weights[i] - PRIOR[i]);
      }
    }
    return { hit, forced, turn, p: options.find((o) => o.to === to).p };
  }

  /** The most lopsided habit seen so far, for the radio and the debrief. */
  function insight() {
    let best = null;
    for (const mood of ['pressure', 'calm']) {
      const c = counts[mood];
      const n = c.straight + c.left + c.right + c.uturn;
      if (n < 6) continue;
      for (const turn of ['left', 'right', 'straight']) {
        const share = c[turn] / n;
        if (!best || share > best.share) best = { mood, turn, share, n };
      }
    }
    return best;
  }

  return {
    predict, observe, insight, stats, counts, weights,
    weightTable: () => Object.fromEntries(FEATURES.map((f, i) => [f, weights[i]])),
    toJSON: () => ({ weights: [...weights], counts, stats: { ...stats } })
  };
}
