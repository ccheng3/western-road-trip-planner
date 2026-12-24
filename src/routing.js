(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
  } else {
    root.TripRouting = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function buildAdjacency(nodes, edges) {
    const adj = {};
    for (const id of Object.keys(nodes)) adj[id] = [];
    for (const [a, b, miles, hwy] of edges) {
      adj[a].push({ to: b, miles, hwy });
      adj[b].push({ to: a, miles, hwy });
    }
    return adj;
  }

  function shortestPath(nodes, adj, start, end) {
    if (start === end) return { miles: 0, nodes: [start], hwys: [], legs: [] };
    const dist = {};
    const prev = {};
    const visited = new Set();
    for (const id of Object.keys(nodes)) dist[id] = Infinity;
    dist[start] = 0;

    while (true) {
      let u = null;
      let best = Infinity;
      for (const id of Object.keys(nodes)) {
        if (!visited.has(id) && dist[id] < best) {
          best = dist[id];
          u = id;
        }
      }
      if (u === null || u === end) break;
      visited.add(u);
      for (const e of adj[u]) {
        const alt = dist[u] + e.miles;
        if (alt < dist[e.to]) {
          dist[e.to] = alt;
          prev[e.to] = { from: u, hwy: e.hwy, miles: e.miles };
        }
      }
    }

    const pathNodes = [];
    const rawHwys = [];
    const legs = [];
    let cur = end;
    while (cur !== start) {
      const p = prev[cur];
      if (!p) return null;
      pathNodes.unshift(cur);
      rawHwys.unshift(p.hwy);
      legs.unshift({ from: p.from, to: cur, hwy: p.hwy, miles: p.miles });
      cur = p.from;
    }
    pathNodes.unshift(start);

    const hwys = [];
    for (const h of rawHwys) {
      if (hwys[hwys.length - 1] !== h) hwys.push(h);
    }

    return { miles: dist[end], nodes: pathNodes, hwys, legs };
  }

  function computeTrip(nodes, adj, origin, stops, roundTrip) {
    const seq = [origin, ...stops];
    if (roundTrip && stops.length > 0) seq.push(origin);

    const legs = [];
    let totalMiles = 0;
    for (let i = 0; i < seq.length - 1; i++) {
      const sp = shortestPath(nodes, adj, seq[i], seq[i + 1]);
      legs.push({ from: seq[i], to: seq[i + 1], ...sp });
      totalMiles += sp.miles;
    }
    return { seq, legs, totalMiles };
  }

  function optimizeStopOrder(nodes, adj, origin, stops, roundTrip) {
    if (stops.length < 2) return [...stops];
    const all = [origin, ...stops];
    const d = {};
    for (const a of all) {
      d[a] = {};
      for (const b of all) {
        d[a][b] = a === b ? 0 : shortestPath(nodes, adj, a, b).miles;
      }
    }

    // Nearest-neighbor seed
    const unvisited = new Set(stops);
    let order = [];
    let cur = origin;
    while (unvisited.size > 0) {
      let next = null;
      let best = Infinity;
      for (const cand of unvisited) {
        if (d[cur][cand] < best) {
          best = d[cur][cand];
          next = cand;
        }
      }
      order.push(next);
      unvisited.delete(next);
      cur = next;
    }

    const routeCost = (arr) => {
      let sum = 0;
      let prev = origin;
      for (const x of arr) {
        sum += d[prev][x];
        prev = x;
      }
      if (roundTrip) sum += d[prev][origin];
      return sum;
    };

    // 2-opt refinement
    let improved = true;
    while (improved) {
      improved = false;
      const bestCost = routeCost(order);
      for (let i = 0; i < order.length - 1; i++) {
        for (let j = i + 1; j < order.length; j++) {
          const candidate = [
            ...order.slice(0, i),
            ...order.slice(i, j + 1).reverse(),
            ...order.slice(j + 1)
          ];
          if (routeCost(candidate) + 0.01 < bestCost) {
            order = candidate;
            improved = true;
            break;
          }
        }
        if (improved) break;
      }
    }

    return order;
  }

  function formatTime(hours) {
    const totalMins = Math.round(hours * 60);
    const h = Math.floor(totalMins / 60);
    const m = totalMins % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  }

  return { buildAdjacency, shortestPath, computeTrip, optimizeStopOrder, formatTime };
});
