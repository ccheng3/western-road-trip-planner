(function () {
  const { PROJECTION_BOUNDS, STATES, NODES, EDGES, SHIELDS, PRESETS } = window.TripData;
  const { buildAdjacency, shortestPath, computeTrip, optimizeStopOrder, formatTime } = window.TripRouting;

  const SVG_W = 820;
  const SVG_H = 690;
  const PAD = 18;
  const dataW = (PROJECTION_BOUNDS.lonMax - PROJECTION_BOUNDS.lonMin) * PROJECTION_BOUNDS.cosLat;
  const dataH = PROJECTION_BOUNDS.latMax - PROJECTION_BOUNDS.latMin;
  const scale = Math.min((SVG_W - PAD * 2) / dataW, (SVG_H - PAD * 2) / dataH);
  const offsetX = (SVG_W - dataW * scale) / 2;
  const offsetY = (SVG_H - dataH * scale) / 2;

  function project(lon, lat) {
    return [
      offsetX + (lon - PROJECTION_BOUNDS.lonMin) * PROJECTION_BOUNDS.cosLat * scale,
      offsetY + (PROJECTION_BOUNDS.latMax - lat) * scale
    ];
  }

  function ptsToPath(coords, close = true) {
    return (
      coords
        .map(([lon, lat], i) => {
          const [x, y] = project(lon, lat);
          return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(' ') + (close ? ' Z' : '')
    );
  }

  function svgEl(tag, attrs = {}) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    return el;
  }

  function formatMoney(v) {
    return '$' + Math.round(v).toLocaleString('en-US');
  }

  const adj = buildAdjacency(NODES, EDGES);
  const fromIrvine = {};
  for (const id of Object.keys(NODES)) {
    if (NODES[id].major && !NODES[id].origin) {
      fromIrvine[id] = shortestPath(NODES, adj, 'irvine', id);
    }
  }

  // Load initial stops from URL hash if present
  function loadStopsFromHash() {
    const match = window.location.hash.match(/stops=([^&]+)/);
    if (!match) return [...PRESETS.rockies].filter((id) => id !== 'santafe');
    return match[1]
      .split(',')
      .map((s) => s.trim())
      .filter((id) => id && fromIrvine[id]);
  }

  const state = {
    stops: loadStopsFromHash(),
    roundTrip: true,
    speed: 65,
    mpg: 28,
    gasPrice: 4.5,
    maxHours: 8,
    radiusHours: 'all',
    showShields: true,
    showStates: true,
    activeTab: 'itinerary',
    search: ''
  };

  function syncHash() {
    const next = state.stops.length > 0 ? `#stops=${state.stops.join(',')}` : '#';
    if (window.location.hash !== next) {
      history.replaceState(null, '', next);
    }
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2000);
  }

  // Theme setup
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const savedTheme = localStorage.getItem('roadtrip-theme');
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const btn = document.getElementById('themeBtn');
    btn.textContent = theme === 'dark' ? 'Light' : 'Dark';
  }
  applyTheme(savedTheme || (prefersDark ? 'dark' : 'light'));

  // Static map layers
  function renderStaticMap() {
    const statesLayer = document.getElementById('layer-states');
    const labelsLayer = document.getElementById('layer-state-labels');
    const hwysLayer = document.getElementById('layer-highways');
    const juncLayer = document.getElementById('layer-junctions');
    const shieldLayer = document.getElementById('layer-shields');

    statesLayer.innerHTML = '';
    labelsLayer.innerHTML = '';
    hwysLayer.innerHTML = '';
    juncLayer.innerHTML = '';
    shieldLayer.innerHTML = '';

    for (const s of STATES) {
      statesLayer.appendChild(
        svgEl('path', {
          d: ptsToPath(s.pts, true),
          fill: s.subtle ? 'var(--bg)' : 'var(--card)',
          'fill-opacity': s.subtle ? '0.6' : '0.9',
          stroke: 'var(--border)',
          'stroke-width': s.subtle ? '1' : '1.4',
          'stroke-linejoin': 'round'
        })
      );
      if (!s.subtle) {
        const [lx, ly] = project(s.label[0], s.label[1]);
        const txt = svgEl('text', {
          x: lx,
          y: ly,
          'text-anchor': 'middle',
          'dominant-baseline': 'middle',
          fill: 'var(--muted)',
          opacity: '0.32',
          'font-size': '15',
          'font-weight': '700',
          'letter-spacing': '0.12em'
        });
        txt.textContent = s.code;
        labelsLayer.appendChild(txt);
      }
    }

    for (const [a, b] of EDGES) {
      const [x1, y1] = project(NODES[a].lon, NODES[a].lat);
      const [x2, y2] = project(NODES[b].lon, NODES[b].lat);
      hwysLayer.appendChild(
        svgEl('line', {
          x1,
          y1,
          x2,
          y2,
          stroke: 'var(--muted)',
          'stroke-opacity': '0.42',
          'stroke-width': '2',
          'stroke-linecap': 'round'
        })
      );
    }

    for (const n of Object.values(NODES)) {
      if (n.major) continue;
      const [x, y] = project(n.lon, n.lat);
      juncLayer.appendChild(
        svgEl('circle', { cx: x, cy: y, r: '2.5', fill: 'var(--muted)', opacity: '0.45' })
      );
    }

    for (const [lon, lat, label] of SHIELDS) {
      const [x, y] = project(lon, lat);
      const g = svgEl('g', { transform: `translate(${x.toFixed(1)}, ${y.toFixed(1)})` });
      const w = label.length >= 5 ? 40 : label.length === 4 ? 34 : 28;
      g.appendChild(
        svgEl('rect', {
          x: -w / 2,
          y: -10,
          width: w,
          height: 20,
          rx: 4,
          fill: 'var(--card)',
          stroke: 'var(--border)',
          'stroke-width': '1.2'
        })
      );
      const t = svgEl('text', {
        x: 0,
        y: 1,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '12',
        fill: 'var(--muted)',
        class: 'shield-text'
      });
      t.textContent = label;
      g.appendChild(t);
      shieldLayer.appendChild(g);
    }
  }

  function renderMapDynamic(trip) {
    document.getElementById('layer-shields').style.display = state.showShields ? 'block' : 'none';
    document.getElementById('layer-state-labels').style.display = state.showStates ? 'block' : 'none';

    const glowLayer = document.getElementById('layer-route-glow');
    const routeLayer = document.getElementById('layer-route');
    const citiesLayer = document.getElementById('layer-cities');
    glowLayer.innerHTML = '';
    routeLayer.innerHTML = '';
    citiesLayer.innerHTML = '';

    for (const leg of trip.legs) {
      for (const l of leg.legs) {
        const [x1, y1] = project(NODES[l.from].lon, NODES[l.from].lat);
        const [x2, y2] = project(NODES[l.to].lon, NODES[l.to].lat);
        glowLayer.appendChild(
          svgEl('line', {
            x1, y1, x2, y2,
            stroke: 'var(--primary)',
            'stroke-width': '7',
            'stroke-opacity': '0.26',
            'stroke-linecap': 'round'
          })
        );
        routeLayer.appendChild(
          svgEl('line', {
            x1, y1, x2, y2,
            stroke: 'var(--primary)',
            'stroke-width': '3.2',
            'stroke-linecap': 'round'
          })
        );
        routeLayer.appendChild(
          svgEl('line', {
            x1, y1, x2, y2,
            stroke: 'var(--primary-fg)',
            'stroke-opacity': '0.62',
            'stroke-width': '1.4',
            'stroke-linecap': 'round',
            class: 'route-flow'
          })
        );
      }
    }

    const maxH = state.radiusHours === 'all' ? Infinity : Number(state.radiusHours);
    const stopIdx = {};
    state.stops.forEach((id, i) => { stopIdx[id] = i + 1; });

    const majorIds = Object.keys(NODES).filter((id) => NODES[id].major);
    majorIds.sort((a, b) => {
      const rank = (id) => (NODES[id].origin ? 3 : stopIdx[id] ? 2 : 1);
      return rank(a) - rank(b);
    });

    for (const id of majorIds) {
      const n = NODES[id];
      const [x, y] = project(n.lon, n.lat);
      const directHrs = n.origin ? 0 : fromIrvine[id].miles / state.speed;
      const inRadius = n.origin || directHrs <= maxH || Boolean(stopIdx[id]);

      const g = svgEl('g', {
        class: `city-node ${inRadius ? '' : 'dimmed'}`,
        transform: `translate(${x.toFixed(1)}, ${y.toFixed(1)})`
      });

      const isSelected = Boolean(stopIdx[id]);
      if (n.origin) {
        g.appendChild(svgEl('circle', { r: '14', fill: 'var(--primary)', opacity: '0.2' }));
        g.appendChild(svgEl('circle', { r: '9.5', fill: 'var(--primary)', stroke: 'var(--card)', 'stroke-width': '2' }));
        const star = svgEl('text', {
          x: 0, y: 1, 'text-anchor': 'middle', 'dominant-baseline': 'middle',
          'font-size': '12', 'font-weight': '800', fill: 'var(--primary-fg)'
        });
        star.textContent = '★';
        g.appendChild(star);
      } else if (isSelected) {
        g.appendChild(svgEl('circle', { r: '10.5', fill: 'var(--accent)', stroke: 'var(--card)', 'stroke-width': '2' }));
        const num = svgEl('text', {
          x: 0, y: 0.5, 'text-anchor': 'middle', 'dominant-baseline': 'middle',
          'font-size': '12', 'font-weight': '800', fill: 'var(--primary-fg)'
        });
        num.textContent = String(stopIdx[id]);
        g.appendChild(num);
      } else {
        g.appendChild(svgEl('circle', { r: '6', fill: 'var(--card)', stroke: 'var(--fg)', 'stroke-width': '2' }));
      }

      const lbl = svgEl('text', {
        x: n.dx || 10,
        y: n.dy || 4,
        'text-anchor': n.anchor || 'start',
        'font-size': n.origin ? '13' : '12',
        'font-weight': n.origin || isSelected ? '700' : '600',
        fill: 'var(--fg)',
        stroke: 'var(--content)',
        'stroke-width': '3.5',
        'paint-order': 'stroke fill'
      });
      lbl.textContent = n.name;
      g.appendChild(lbl);

      g.appendChild(svgEl('circle', { r: '14', fill: 'transparent' }));
      g.addEventListener('mouseenter', (ev) => showTooltip(ev, id));
      g.addEventListener('mousemove', moveTooltip);
      g.addEventListener('mouseleave', hideTooltip);
      if (!n.origin) g.addEventListener('click', () => toggleStop(id));

      citiesLayer.appendChild(g);
    }
  }

  function showTooltip(ev, id) {
    const n = NODES[id];
    const tt = document.getElementById('tooltip');
    document.getElementById('tt-title').textContent = `${n.name}, ${n.state}`;
    if (n.origin) {
      document.getElementById('tt-metrics').textContent = 'Starting hub (Orange County)';
      document.getElementById('tt-route').textContent = 'I-5 · I-15 / I-10 access';
      document.getElementById('tt-hint').textContent = 'Click any other city to build a route';
    } else {
      const sp = fromIrvine[id];
      const hrs = sp.miles / state.speed;
      const gas = (sp.miles / state.mpg) * state.gasPrice;
      document.getElementById('tt-metrics').textContent = `${sp.miles.toLocaleString()} mi · ${formatTime(hrs)} · ~${formatMoney(gas)} one-way`;
      document.getElementById('tt-route').textContent = sp.hwys.join(' → ');
      document.getElementById('tt-hint').textContent = state.stops.includes(id)
        ? 'Click to remove from trip'
        : 'Click to add to trip';
    }
    tt.classList.remove('hidden');
    moveTooltip(ev);
  }

  function moveTooltip(ev) {
    const tt = document.getElementById('tooltip');
    const wrap = tt.parentElement.getBoundingClientRect();
    let left = ev.clientX - wrap.left + 14;
    let top = ev.clientY - wrap.top - 10;
    if (left + 235 > wrap.width) left = ev.clientX - wrap.left - 240;
    if (top + 100 > wrap.height) top = ev.clientY - wrap.top - 100;
    tt.style.left = `${Math.max(8, left)}px`;
    tt.style.top = `${Math.max(8, top)}px`;
  }

  function hideTooltip() {
    document.getElementById('tooltip').classList.add('hidden');
  }

  function renderSidebar(trip) {
    const totalHours = trip.totalMiles / state.speed;
    const days = trip.totalMiles > 0 ? Math.ceil(totalHours / state.maxHours) : 0;
    const gasCost = (trip.totalMiles / state.mpg) * state.gasPrice;

    document.getElementById('kpi-miles').textContent = `${trip.totalMiles.toLocaleString()} mi`;
    document.getElementById('kpi-time').textContent = formatTime(totalHours);
    document.getElementById('kpi-days').textContent = days === 1 ? '1 day' : `${days} days`;
    document.getElementById('kpi-cost').textContent = formatMoney(gasCost);
    document.getElementById('optimizeBtn').disabled = state.stops.length < 2;
    document.getElementById('shareBtn').disabled = state.stops.length === 0;
    document.getElementById('stopCount').textContent = String(state.stops.length);

    const allMajor = Object.keys(fromIrvine);
    document.getElementById('cityCount').textContent = String(allMajor.length);

    const itinEl = document.getElementById('tab-itinerary');
    if (state.stops.length === 0) {
      itinEl.innerHTML = `
        <div class="empty-state">
          <strong>No stops selected yet</strong>
          Click cities on the map, pick a preset above, or switch to the <b>All Cities</b> tab.
        </div>`;
    } else {
      let dayNum = 1;
      let hrsToday = 0;
      const rows = [];

      trip.legs.forEach((leg, i) => {
        const legHrs = leg.miles / state.speed;
        const isReturn = state.roundTrip && i === trip.legs.length - 1;
        const dest = NODES[leg.to];
        const src = NODES[leg.from];

        if (i === 0 || hrsToday + legHrs > state.maxHours * 1.05) {
          if (i !== 0) { dayNum++; hrsToday = 0; }
          rows.push(`<div class="day-divider"><span>Day ${dayNum}</span></div>`);
        }
        hrsToday += legHrs;

        const controls = isReturn ? '' : `
          <div class="icon-btns">
            <button data-move="${i},-1" class="icon-btn" ${i === 0 ? 'disabled' : ''} title="Move up">&uarr;</button>
            <button data-move="${i},1" class="icon-btn" ${i === state.stops.length - 1 ? 'disabled' : ''} title="Move down">&darr;</button>
            <button data-remove="${leg.to}" class="icon-btn danger" title="Remove">&times;</button>
          </div>`;

        rows.push(`
          <div class="stop-card">
            <span class="badge ${isReturn ? 'badge-origin' : 'badge-stop'}">${isReturn ? '★' : i + 1}</span>
            <div class="stop-main">
              <div class="stop-top">
                <div class="stop-name">${dest.name}, ${dest.state}${isReturn ? ' (Return)' : ''}</div>
                ${controls}
              </div>
              <div class="stop-meta tabular-nums">
                from ${src.name} &middot; <strong>${leg.miles.toLocaleString()} mi</strong> &middot; ${formatTime(legHrs)}
              </div>
              <div class="hwy-list">
                ${leg.hwys.map((h) => `<span class="hwy-pill">${h}</span>`).join('')}
              </div>
            </div>
          </div>`);
      });

      itinEl.innerHTML = rows.join('');
      itinEl.querySelectorAll('[data-move]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const [idx, dir] = btn.dataset.move.split(',').map(Number);
          const target = idx + dir;
          if (target < 0 || target >= state.stops.length) return;
          const copy = [...state.stops];
          [copy[idx], copy[target]] = [copy[target], copy[idx]];
          state.stops = copy;
          render();
        });
      });
      itinEl.querySelectorAll('[data-remove]').forEach((btn) => {
        btn.addEventListener('click', () => toggleStop(btn.dataset.remove));
      });
    }

    const cityListEl = document.getElementById('cityList');
    const q = state.search.trim().toLowerCase();
    const sorted = allMajor
      .filter((id) => {
        if (!q) return true;
        const n = NODES[id];
        return `${n.name} ${n.state}`.toLowerCase().includes(q);
      })
      .sort((a, b) => fromIrvine[a].miles - fromIrvine[b].miles);

    cityListEl.innerHTML = sorted
      .map((id) => {
        const n = NODES[id];
        const sp = fromIrvine[id];
        const added = state.stops.includes(id);
        return `
          <div class="city-row">
            <div style="min-width:0">
              <div class="stop-name">${n.name}, ${n.state}</div>
              <div class="stop-meta tabular-nums">${sp.miles.toLocaleString()} mi &middot; ${formatTime(sp.miles / state.speed)} &middot; ${sp.hwys[0]}</div>
            </div>
            <button data-toggle="${id}" class="btn ${added ? 'btn-primary' : ''}">${added ? 'Added' : '+ Add'}</button>
          </div>`;
      })
      .join('');

    cityListEl.querySelectorAll('[data-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => toggleStop(btn.dataset.toggle));
    });
  }

  function toggleStop(id) {
    const idx = state.stops.indexOf(id);
    if (idx >= 0) state.stops.splice(idx, 1);
    else state.stops.push(id);
    render();
  }

  function render() {
    syncHash();
    const trip = computeTrip(NODES, adj, 'irvine', state.stops, state.roundTrip);
    renderMapDynamic(trip);
    renderSidebar(trip);
  }

  // Events
  document.querySelectorAll('.preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.stops = [...PRESETS[btn.dataset.preset]];
      render();
    });
  });

  document.getElementById('clearBtn').addEventListener('click', () => {
    state.stops = [];
    render();
  });

  document.getElementById('themeBtn').addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    localStorage.setItem('roadtrip-theme', next);
    applyTheme(next);
  });

  document.getElementById('roundTripToggle').addEventListener('change', (e) => {
    state.roundTrip = e.target.checked;
    render();
  });

  document.getElementById('optimizeBtn').addEventListener('click', () => {
    const before = computeTrip(NODES, adj, 'irvine', state.stops, state.roundTrip).totalMiles;
    state.stops = optimizeStopOrder(NODES, adj, 'irvine', state.stops, state.roundTrip);
    const after = computeTrip(NODES, adj, 'irvine', state.stops, state.roundTrip).totalMiles;
    render();
    const saved = before - after;
    showToast(saved > 0 ? `Optimized! Saved ${saved.toLocaleString()} mi` : 'Already optimal order');
  });

  document.getElementById('shareBtn').addEventListener('click', async () => {
    syncHash();
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast('Shareable trip URL copied!');
    } catch {
      showToast('Trip URL updated in address bar');
    }
  });

  document.getElementById('toggleShields').addEventListener('change', (e) => {
    state.showShields = e.target.checked;
    render();
  });

  document.getElementById('toggleStates').addEventListener('change', (e) => {
    state.showStates = e.target.checked;
    render();
  });

  document.querySelectorAll('.radius-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.radiusHours = btn.dataset.radius;
      document.querySelectorAll('.radius-btn').forEach((b) => {
        b.classList.toggle('active', b === btn);
      });
      render();
    });
  });

  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeTab = btn.dataset.tab;
      document.querySelectorAll('.tab-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.tab === state.activeTab);
      });
      document.getElementById('panel-itinerary').classList.toggle('hidden', state.activeTab !== 'itinerary');
      document.getElementById('panel-cities').classList.toggle('hidden', state.activeTab !== 'cities');
    });
  });

  document.getElementById('citySearch').addEventListener('input', (e) => {
    state.search = e.target.value;
    render();
  });

  const sliders = [
    ['opt-speed', 'val-speed', 'speed', (v) => `${v} mph`],
    ['opt-mpg', 'val-mpg', 'mpg', (v) => `${v} mpg`],
    ['opt-gas', 'val-gas', 'gasPrice', (v) => `$${Number(v).toFixed(2)} / gal`],
    ['opt-hours', 'val-hours', 'maxHours', (v) => `${v} hrs`]
  ];
  for (const [inputId, labelId, key, fmt] of sliders) {
    document.getElementById(inputId).addEventListener('input', (e) => {
      state[key] = Number(e.target.value);
      document.getElementById(labelId).textContent = fmt(state[key]);
      render();
    });
  }

  renderStaticMap();
  render();
})();
