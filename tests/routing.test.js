const test = require('node:test');
const assert = require('node:assert/strict');
const { NODES, EDGES } = require('../src/data');
const {
  buildAdjacency,
  shortestPath,
  computeTrip,
  optimizeStopOrder,
  formatTime
} = require('../src/routing');

const adj = buildAdjacency(NODES, EDGES);
const majorDestinations = Object.keys(NODES).filter(
  (id) => NODES[id].major && !NODES[id].origin
);

test('all 21 major Western cities are reachable from Irvine', () => {
  assert.equal(majorDestinations.length, 21);
  for (const id of majorDestinations) {
    const sp = shortestPath(NODES, adj, 'irvine', id);
    assert.ok(sp, `${id} should be reachable`);
    assert.ok(sp.miles > 0, `${id} distance should be positive`);
    assert.equal(sp.nodes[0], 'irvine');
    assert.equal(sp.nodes[sp.nodes.length - 1], id);
    assert.ok(sp.hwys.length >= 1);
  }
});

test('enforces pure interstate routing (Las Vegas -> Reno loops via SoCal/I-5 instead of US-95)', () => {
  const sp = shortestPath(NODES, adj, 'vegas', 'reno');
  assert.deepEqual(sp.hwys, ['I-15', 'I-10', 'I-5', 'I-80']);
  assert.equal(sp.miles, 155 + 70 + 60 + 110 + 215 + 65 + 132);
});

test('compresses consecutive identical highways', () => {
  const sp = shortestPath(NODES, adj, 'irvine', 'seattle');
  assert.deepEqual(sp.hwys, ['I-5']);
});

test('round trip doubles single-destination mileage and returns to origin', () => {
  const oneWay = computeTrip(NODES, adj, 'irvine', ['denver'], false);
  const round = computeTrip(NODES, adj, 'irvine', ['denver'], true);
  assert.equal(round.totalMiles, oneWay.totalMiles * 2);
  assert.equal(round.seq[0], 'irvine');
  assert.equal(round.seq[round.seq.length - 1], 'irvine');
});

test('optimizeStopOrder reduces or preserves mileage on scrambled loop', () => {
  const scrambled = ['seattle', 'phoenix', 'portland', 'tucson', 'sf', 'albuq'];
  const before = computeTrip(NODES, adj, 'irvine', scrambled, true).totalMiles;
  const opt = optimizeStopOrder(NODES, adj, 'irvine', scrambled, true);
  const after = computeTrip(NODES, adj, 'irvine', opt, true).totalMiles;
  assert.equal(opt.length, scrambled.length);
  assert.deepEqual([...opt].sort(), [...scrambled].sort());
  assert.ok(after < before, `expected optimized (${after}) < scrambled (${before})`);
});

test('formatTime handles sub-hour and multi-hour durations', () => {
  assert.equal(formatTime(0.5), '30m');
  assert.equal(formatTime(2.5), '2h 30m');
  assert.equal(formatTime(0), '0m');
});
