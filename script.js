/**
 * EV MAPS - GOOGLE MAPS STYLE CHARGING STATION NAVIGATION
 * Features:
 * - Weighted Graph with Dijkstra & A* routing
 * - Real-time Charging Station Slot/Capacity Management (Trống / Đang sạc / Đầy / Bảo trì)
 * - Battery & Range Management with Consumption Simulation
 * - Google Maps Style Turn-by-Turn Navigation with Animated Vehicle
 * - Interactive Map Canvas (Pan, Zoom, Touch, Recenter, Traffic Layer)
 * - Mobile-first Draggable Bottom Sheet & Modals
 */

(function () {
  'use strict';

  // =========================================================================
  // 1. GRAPH TOPOLOGY & STATION DATA (Vĩnh Long - Cần Thơ - Trà Vinh Google Maps)
  // =========================================================================

  const MAP_W = 1200;
  const MAP_H = 620;
  const PX_PER_KM = 22;

  // Node definitions: [Name, X, Y, Type ('l'=location, 'j'=junction, 's'=station), Address/Desc]
  const RAW_NODES = [
    ["Ngã Bảy", 90, 325, "l", "QL1A · TP. Ngã Bảy, Hậu Giang"],
    ["Kế Sách", 275, 420, "j", "QL1A / DT1 · Kế Sách, Sóc Trăng"],
    ["An Lạc Thôn", 240, 220, "j", "QL91B · Bờ Tây Sông Hậu"],
    ["Lục Sĩ Thành", 205, 118, "j", "Cù lao Lục Sĩ Thành, Trà Ôn"],
    ["Trạm S1 - Trà Ôn", 318, 132, "s", "QL54 · Thị trấn Trà Ôn, Vĩnh Long"],
    ["Tam Ngãi", 385, 200, "j", "QL54 · Tam Ngãi, Cầu Kè"],
    ["Trạm S2 - Cầu Kè", 445, 248, "s", "QL54 · Thị trấn Cầu Kè, Trà Vinh"],
    ["Hiếu Thành", 475, 92, "j", "DT907 · Vũng Liêm, Vĩnh Long"],
    ["An Trường", 575, 138, "j", "DT911 · Càng Long, Trà Vinh"],
    ["Trạm S3 - Càng Long", 640, 68, "s", "QL53 · Thị trấn Càng Long, Trà Vinh"],
    ["Long Đức (KCN)", 785, 108, "l", "QL53 / DT913 · KCN Long Đức, Trà Vinh"],
    ["Trạm S4 - TP. Trà Vinh", 805, 196, "s", "QL53 / QL60 · Trung tâm TP. Trà Vinh"],
    ["Châu Thành", 792, 304, "j", "QL53 / QL54 · Châu Thành, Trà Vinh"],
    ["Trạm S5 - Tiểu Cần", 600, 324, "s", "QL54 / QL60 · Thị trấn Tiểu Cần"],
    ["Tân Hòa", 542, 405, "j", "QL60 · Tân Hòa, Tiểu Cần"],
    ["Đại Ngãi", 452, 488, "j", "QL60 / QL91B · Bến phà & Cầu Đại Ngãi"],
    ["Tập Sơn", 745, 422, "j", "QL54 / DT912 · Tập Sơn, Trà Cú"],
    ["Trạm S6 - Cầu Ngang", 932, 385, "s", "QL53 · Thị trấn Cầu Ngang, Trà Vinh"],
    ["Trạm S7 - Trà Cú", 738, 524, "s", "QL54 / DT914 · Thị trấn Trà Cú"],
    ["Thạnh Phú", 1090, 152, "l", "QL57 · Bờ Đông Sông Cổ Chiên"]
  ];

  const NODES = RAW_NODES.map(([name, x, y, type, desc]) => ({ name, x, y, type, desc }));

  // Raw Graph Edges [nodeA, nodeB, roadCode, streetName]
  const RAW_EDGES = [
    [0, 1, "QL1A", "Quốc lộ 1A"],
    [0, 2, "QL91B", "Quốc lộ 91B"],
    [1, 15, "QL60", "Quốc lộ 60"],
    [2, 15, "QL91B", "Quốc lộ 91B (Nam Sông Hậu)"],
    [2, 3, "DT904", "Phà Lục Sĩ Thành"],
    [3, 4, "QL54", "Quốc lộ 54"],
    [4, 5, "QL54", "Quốc lộ 54"],
    [4, 7, "DT907", "Đường tỉnh 907"],
    [5, 6, "QL54", "Quốc lộ 54"],
    [6, 8, "DT911", "Đường tỉnh 911"],
    [6, 13, "QL54", "Quốc lộ 54"],
    [7, 8, "DT907", "Đường tỉnh 907"],
    [7, 9, "QL53", "Quốc lộ 53"],
    [8, 9, "DT911", "Đường tỉnh 911"],
    [8, 11, "QL60", "Quốc lộ 60"],
    [9, 10, "DT913", "Đường tỉnh 913"],
    [10, 11, "QL53", "Quốc lộ 53"],
    [10, 19, "QL57", "Quốc lộ 57 (Qua Cổ Chiên)"],
    [11, 12, "QL53", "Quốc lộ 53"],
    [11, 13, "QL60", "Quốc lộ 60"],
    [12, 13, "DT912", "Đường tỉnh 912"],
    [12, 16, "QL54", "Quốc lộ 54"],
    [12, 17, "QL53", "Quốc lộ 53"],
    [13, 14, "QL60", "Quốc lộ 60"],
    [13, 16, "DT912", "Đường tỉnh 912"],
    [14, 15, "QL60", "Quốc lộ 60 (Cầu Đại Ngãi)"],
    [14, 18, "QL54", "Quốc lộ 54"],
    [16, 17, "DT912", "Tuyến Cầu Ngang"],
    [16, 18, "QL54", "Quốc lộ 54"],
    [17, 18, "QL53", "Quốc lộ 53"]
  ];

  // Compute edge distances (km) and traffic multipliers
  const EDGES = RAW_EDGES.map(([a, b, code, street]) => {
    const dx = NODES[a].x - NODES[b].x;
    const dy = NODES[a].y - NODES[b].y;
    const km = Math.round((Math.hypot(dx, dy) / PX_PER_KM) * 10) / 10;
    const t = 1 + ((a * 7 + b * 3) % 5) * 0.25;
    return { a, b, code, km: Math.max(1.2, km), t, street };
  });

  // Graph Adjacency List
  const ADJ = NODES.map(() => []);
  EDGES.forEach((e) => {
    ADJ[e.a].push({ to: e.b, edge: e });
    ADJ[e.b].push({ to: e.a, edge: e });
  });

  // =========================================================================
  // 2. REAL-TIME CHARGING STATION SLOTS & STATE
  // =========================================================================

  function createDefaultStations() {
    return {
      4: {
        id: 4,
        name: "Trạm S1 - Trà Ôn",
        kw: 150,
        address: "QL54 · Thị trấn Trà Ôn, Vĩnh Long",
        slots: [
          { id: 1, kw: 150, status: "free" },
          { id: 2, kw: 150, status: "occupied", car: "VF 8 (68%)" },
          { id: 3, kw: 60, status: "free" },
          { id: 4, kw: 60, status: "free" }
        ]
      },
      6: {
        id: 6,
        name: "Trạm S2 - Cầu Kè",
        kw: 150,
        address: "QL54 · Thị trấn Cầu Kè, Trà Vinh",
        slots: [
          { id: 1, kw: 150, status: "free" },
          { id: 2, kw: 150, status: "free" },
          { id: 3, kw: 150, status: "occupied", car: "VF 5 (80%)" },
          { id: 4, kw: 60, status: "free" }
        ]
      },
      9: {
        id: 9,
        name: "Trạm S3 - Càng Long",
        kw: 60,
        address: "QL53 · Thị trấn Càng Long, Trà Vinh",
        slots: [
          { id: 1, kw: 60, status: "free" },
          { id: 2, kw: 60, status: "occupied", car: "VF e34 (75%)" },
          { id: 3, kw: 22, status: "free" }
        ]
      },
      11: {
        id: 11,
        name: "Trạm S4 - TP. Trà Vinh",
        kw: 150,
        address: "QL53 / QL60 · Trung tâm TP. Trà Vinh",
        slots: [
          { id: 1, kw: 150, status: "free" },
          { id: 2, kw: 150, status: "free" },
          { id: 3, kw: 150, status: "free" },
          { id: 4, kw: 150, status: "occupied", car: "Taxi Xanh SM" },
          { id: 5, kw: 60, status: "free" },
          { id: 6, kw: 60, status: "free" }
        ]
      },
      13: {
        id: 13,
        name: "Trạm S5 - Tiểu Cần",
        kw: 50,
        address: "QL54 / QL60 · Thị trấn Tiểu Cần, Trà Vinh",
        slots: [
          { id: 1, kw: 50, status: "free" },
          { id: 2, kw: 50, status: "occupied", car: "Ioniq 5 (88%)" },
          { id: 3, kw: 50, status: "free" }
        ]
      },
      17: {
        id: 17,
        name: "Trạm S6 - Cầu Ngang",
        kw: 50,
        address: "QL53 · Thị trấn Cầu Ngang, Trà Vinh",
        slots: [
          { id: 1, kw: 50, status: "free" },
          { id: 2, kw: 22, status: "maintenance" },
          { id: 3, kw: 50, status: "free" }
        ]
      },
      18: {
        id: 18,
        name: "Trạm S7 - Trà Cú",
        kw: 22,
        address: "QL54 · Thị trấn Trà Cú, Trà Vinh",
        slots: [
          { id: 1, kw: 22, status: "occupied", car: "Xe tải EV (45%)" },
          { id: 2, kw: 22, status: "occupied", car: "VF e34 (92%)" }
        ] // Ban đầu ĐẦY (0/2 trống)
      }
    };
  }

  // Application Global State
  const AppState = {
    currentNode: 5, // Starting at "Tam Ngãi" (QL54)
    batteryPct: 45, // Current battery %
    vehicleType: 'car', // 'car' or 'robot'
    selectedStationId: null, // User manually pinned station
    activeRoute: null, // Current computed best route
    weightMode: 'd', // 'd' = Distance, 'c' = Cost / Traffic
    algorithm: 'a', // 'a' = A*, 'd' = Dijkstra
    activeFilter: 'all', // 'all', 'available', 'fast', 'in-range'
    mapLayer: 'default', // 'default' | 'satellite'
    showTraffic: false, // Traffic overlay layer
    liveSimActive: false, // IoT automatic random charging simulation
    simTimer: null,
    navigation: {
      active: false,
      speed: 1, // 1x, 2x, 4x
      animId: null,
      currentStepIndex: 0
    },
    // Map Viewport Transformations (Pan & Zoom)
    viewBox: { x: 0, y: 0, w: MAP_W, h: MAP_H },
    isDragging: false,
    dragStart: { x: 0, y: 0 },
    touchDist: 0
  };

  let STATIONS = createDefaultStations();

  // Helper DOM
  const $ = (id) => document.getElementById(id);
  const f1 = (n) => Number(n).toFixed(1);

  // Vehicle configs
  const VEHICLES = {
    car: { name: "Ô tô điện", icon: "🚗", maxRange: 150, capacityKwh: 60 },
    robot: { name: "Robot tự hành", icon: "🤖", maxRange: 40, capacityKwh: 5 }
  };

  function getCurrentVehicle() {
    return VEHICLES[AppState.vehicleType];
  }

  function getRangeRemaining() {
    return (getCurrentVehicle().maxRange * AppState.batteryPct) / 100;
  }

  // Edge weight function
  function getEdgeWeight(edge) {
    return AppState.weightMode === 'd' ? edge.km : edge.km * edge.t;
  }

  // Station slot helper functions
  function getStationSlotStats(st) {
    const total = st.slots.length;
    const free = st.slots.filter((s) => s.status === 'free').length;
    const occupied = st.slots.filter((s) => s.status === 'occupied').length;
    const maintenance = st.slots.filter((s) => s.status === 'maintenance').length;
    const isAvailable = free > 0;
    const isFull = free === 0 && maintenance < total;
    return { total, free, occupied, maintenance, isAvailable, isFull };
  }

  // =========================================================================
  // 3. GRAPH ALGORITHMS: DIJKSTRA & A*
  // =========================================================================

  /**
   * Generalized Search function supporting Dijkstra and A*
   * @param {number} src - Starting node ID
   * @param {function} isGoal - Goal condition function (u) => boolean
   * @param {function} h - Heuristic function h(u) for A* (returns 0 for Dijkstra)
   */
  function runSearch(src, isGoal, h) {
    const D = NODES.map(() => Infinity);
    const P = NODES.map(() => -1);
    const done = new Set();
    D[src] = 0;
    const open = [src];
    let visitedCount = 0;
    let hit = -1;

    while (open.length > 0) {
      // Pick open node with minimum D[u] + h(u)
      let minIdx = 0;
      let minVal = D[open[0]] + h(open[0]);
      for (let i = 1; i < open.length; i++) {
        const val = D[open[i]] + h(open[i]);
        if (val < minVal) {
          minVal = val;
          minIdx = i;
        }
      }

      const u = open.splice(minIdx, 1)[0];
      if (done.has(u)) continue;
      done.add(u);
      visitedCount++;

      if (isGoal(u)) {
        hit = u;
        break;
      }

      for (const { to, edge } of ADJ[u]) {
        const weight = getEdgeWeight(edge);
        const newDist = D[u] + weight;
        if (newDist < D[to]) {
          D[to] = newDist;
          P[to] = u;
          if (!done.has(to) && !open.includes(to)) {
            open.push(to);
          }
        }
      }
    }

    return { D, P, visitedCount, hit };
  }

  // Reconstruct path from predecessor array
  function reconstructPath(P, target) {
    const path = [];
    for (let v = target; v !== -1; v = P[v]) {
      path.unshift(v);
    }
    return path;
  }

  // Total real km of a path
  function getPathKm(path) {
    let sum = 0;
    for (let i = 0; i < path.length - 1; i++) {
      const u = path[i];
      const v = path[i + 1];
      const edgeObj = ADJ[u].find((item) => item.to === v);
      if (edgeObj) sum += edgeObj.edge.km;
    }
    return sum;
  }

  // Find shortest route from currentNode to all stations
  function computeAllRoutes() {
    const currentRange = getRangeRemaining();
    const isFastFilter = AppState.activeFilter === 'fast';
    const isAvailFilter = AppState.activeFilter === 'available';
    const isInRangeFilter = AppState.activeFilter === 'in-range';

    // Run baseline Dijkstra from current node
    const allSearch = runSearch(AppState.currentNode, () => false, () => 0);

    const stationResults = Object.values(STATIONS).map((st) => {
      const sId = st.id;
      const path = allSearch.D[sId] < Infinity ? reconstructPath(allSearch.P, sId) : [];
      const km = path.length ? getPathKm(path) : Infinity;
      const slotStats = getStationSlotStats(st);

      // Check constraints
      const hasSlot = slotStats.free > 0;
      const typeOk = !isFastFilter || st.kw >= 50;
      const inRange = km <= currentRange;

      let reason = null;
      if (!hasSlot) {
        reason = slotStats.maintenance === slotStats.total ? "Trạm đang bảo trì" : "Trạm đã đầy xe (0 chỗ trống)";
      } else if (!typeOk) {
        reason = "Không phải trạm sạc nhanh (< 50 kW)";
      } else if (km === Infinity) {
        reason = "Không có đường đi kết nối";
      } else if (!inRange) {
        reason = `Ngoài tầm pin (cần ${f1(km)} km, xe chỉ còn ${f1(currentRange)} km)`;
      }

      // Filter check
      let filterAllowed = true;
      if (isAvailFilter && !hasSlot) filterAllowed = false;
      if (isFastFilter && st.kw < 50) filterAllowed = false;
      if (isInRangeFilter && !inRange) filterAllowed = false;

      // Battery remaining upon arrival
      const batUsed = (km / getCurrentVehicle().maxRange) * 100;
      const arrivalBattery = Math.max(0, AppState.batteryPct - batUsed);
      const estMinutes = Math.round(km * 2.2);

      return {
        station: st,
        id: sId,
        weight: allSearch.D[sId],
        km,
        path,
        slotStats,
        inRange,
        reason,
        filterAllowed,
        arrivalBattery: Math.round(arrivalBattery),
        estMinutes
      };
    });

    // Candidates: reachable, valid, with available slots
    const validCandidates = stationResults.filter((r) => !r.reason && r.filterAllowed);
    validCandidates.sort((a, b) => a.weight - b.weight);

    let bestStation = null;
    let benchmarkStats = null;

    if (validCandidates.length > 0) {
      const candidateSet = new Set(validCandidates.map((c) => c.id));
      const targetIds = validCandidates.map((c) => c.id);

      // Euclidean heuristic for A*: h(u) = min distance from u to any candidate station
      const heuristic = (u) => {
        let minDist = Infinity;
        for (const tid of targetIds) {
          const d = Math.hypot(NODES[u].x - NODES[tid].x, NODES[u].y - NODES[tid].y) / PX_PER_KM;
          if (d < minDist) minDist = d;
        }
        return minDist;
      };

      const dj = runSearch(AppState.currentNode, (u) => candidateSet.has(u), () => 0);
      const as = runSearch(AppState.currentNode, (u) => candidateSet.has(u), heuristic);

      benchmarkStats = {
        dijkstraVisited: dj.visitedCount,
        astarVisited: as.visitedCount
      };

      const winningId = AppState.algorithm === 'a' ? as.hit : dj.hit;
      bestStation = validCandidates.find((c) => c.id === winningId) || validCandidates[0];
    }

    // Check if user has explicitly selected a station
    let selectedRoute = null;
    if (AppState.selectedStationId !== null) {
      selectedRoute = stationResults.find((r) => r.id === AppState.selectedStationId) || null;
    }
    if (!selectedRoute) {
      selectedRoute = bestStation || (stationResults.find((r) => r.km < Infinity) || null);
    }

    return {
      allResults: stationResults,
      validCandidates,
      bestStation,
      activeRoute: selectedRoute,
      benchmarkStats,
      currentRange
    };
  }

  // =========================================================================
  // 4. GOOGLE MAPS TURN-BY-TURN DIRECTION GENERATOR
  // =========================================================================

  function generateTurnInstructions(path) {
    if (!path || path.length < 2) return [];
    const steps = [];

    // Step 0: Departure
    steps.push({
      type: "depart",
      text: `Xuất phát từ ${NODES[path[0]].name}`,
      sub: NODES[path[0]].desc,
      dist: 0
    });

    for (let i = 0; i < path.length - 1; i++) {
      const u = path[i];
      const v = path[i + 1];
      const edgeObj = ADJ[u].find((item) => item.to === v);
      const edge = edgeObj ? edgeObj.edge : null;
      const street = edge ? edge.street : "Đường nội bộ";
      const dist = edge ? edge.km : 1.0;

      if (i === path.length - 2) {
        // Final destination step
        steps.push({
          type: "arrive",
          text: `Đến đích: ${NODES[v].name}`,
          sub: `${street} · Khoảng ${dist} km`,
          dist: dist
        });
      } else {
        // Intermediate turns
        const nextNode = NODES[v];
        const turnLabel = (i % 2 === 0) ? "Đi thẳng qua" : "Rẽ vào";
        steps.push({
          type: "turn",
          text: `${turnLabel} ${nextNode.name}`,
          sub: `Theo ${street} (${dist} km)`,
          dist: dist
        });
      }
    }

    return steps;
  }

  // =========================================================================
  // 5. SVG MAP RENDERING ENGINE (Google Maps Vĩnh Long - Cần Thơ - Trà Vinh)
  // =========================================================================

  function renderMap(computed) {
    const svg = $("gmap-svg");
    const { activeRoute } = computed;
    const isSat = AppState.mapLayer === 'satellite';

    // Collect route edges as set of "min-max" keys for fast lookup
    const routeEdgeSet = new Set();
    if (activeRoute && activeRoute.path && activeRoute.path.length >= 2) {
      for (let i = 0; i < activeRoute.path.length - 1; i++) {
        const u = activeRoute.path[i];
        const v = activeRoute.path[i + 1];
        routeEdgeSet.add([Math.min(u, v), Math.max(u, v)].join("-"));
      }
    }

    const haloColor = isSat ? "#1c2d22" : "#ffffff";
    const placeColor = isSat ? "#e2e8f0" : "#5f6368";
    const nodeLabelColor = isSat ? "#ffffff" : "#202124";
    const riverTextColor = isSat ? "#7cc4f5" : "#2b7de9";

    // Decorative rural/urban place labels matching the Google Maps screenshot
    const MINOR_PLACES = [
      ["Ngãi Tứ", 252, 32], ["Trà Côn", 345, 34], ["Vĩnh Xuân", 385, 108],
      ["Hòa Bình", 448, 18], ["Nguyệt Lãng", 675, 104], ["Hòa Thuận", 832, 136],
      ["Nguyệt Hóa", 765, 165], ["Song Lộc", 718, 224], ["Hòa Minh", 942, 198],
      ["Đại Điền", 936, 102], ["Long Hòa", 1042, 338], ["An Qui", 1112, 232],
      ["Nhị Trường", 865, 345], ["Hùng Hòa", 672, 355], ["Phong Thạnh", 500, 290],
      ["Lưu Nghiệp Anh", 595, 486], ["Long Hiệp", 815, 488], ["Ngũ Lạc", 912, 540],
      ["Hàm Giang", 652, 588], ["Đôn Châu", 835, 592], ["Long Hữu", 1080, 520],
      ["Búng Tàu", 90, 535], ["Trường Khánh", 395, 538], ["Nhơn Mỹ", 385, 345],
      ["An Thạnh", 518, 542], ["Mỹ Hòa", 42, 425], ["Kế Sách", 285, 392]
    ];

    // Secondary decorative road lines for realistic Google Maps density
    const SEC_ROADS = [
      [15, 250, 90, 325], [90, 325, 40, 490], [90, 325, 240, 220],
      [252, 32, 318, 132], [345, 34, 318, 132], [345, 34, 475, 92],
      [475, 92, 550, 20], [640, 68, 695, 18], [785, 108, 865, 18],
      [805, 196, 945, 175], [932, 385, 1050, 345], [932, 385, 995, 560],
      [738, 524, 650, 605], [738, 524, 835, 592], [275, 420, 120, 575],
      [275, 420, 395, 545], [452, 488, 415, 610], [1090, 152, 1185, 260]
    ];

    let svgHtml = `
      <defs>
        <filter id="map-pin-shadow" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="2" stdDeviation="2.5" flood-opacity="0.3" flood-color="#000" />
        </filter>
        <filter id="route-glow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2.5" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
        <path id="hau-river-label-path" d="M 150,70 Q 310,230 500,455" />
        <path id="co-chien-label-path" d="M 795,38 Q 925,180 1075,385" />
      </defs>

      <!-- Base Landmass -->
      <rect width="${MAP_W}" height="${MAP_H}" fill="var(--bg-map)" />

      <!-- Mekong Delta Greenery & Agricultural Terrain Polygons -->
      <path d="M 0,140 L 180,140 L 290,260 L 390,460 L 210,560 L 0,500 Z" fill="var(--map-greenery)" opacity="0.72" />
      <path d="M 350,150 C 440,120 560,180 620,270 C 660,360 560,440 460,390 C 380,320 330,210 350,150 Z" fill="var(--map-greenery)" opacity="0.65" />
      <path d="M 680,170 C 780,140 930,220 980,350 C 1020,460 910,590 740,560 C 640,520 620,300 680,170 Z" fill="var(--map-greenery)" opacity="0.72" />
      <path d="M 960,10 L 1200,10 L 1200,320 L 1060,260 L 970,130 Z" fill="var(--map-greenery)" opacity="0.78" />
      <path d="M 1010,370 L 1200,350 L 1200,620 L 970,620 Z" fill="var(--map-greenery)" opacity="0.68" />

      <!-- Smaller Mekong Delta Canals / Tributaries -->
      <path d="M 180,0 Q 260,95 235,175 T 315,295" fill="none" stroke="var(--map-water)" stroke-width="7" opacity="0.75" />
      <path d="M 480,0 Q 520,120 610,150 T 760,130" fill="none" stroke="var(--map-water)" stroke-width="5" opacity="0.65" />
      <path d="M 550,310 Q 650,335 760,310 T 980,295" fill="none" stroke="var(--map-water)" stroke-width="5" opacity="0.6" />

      <!-- SÔNG HẬU (Hậu River) with characteristic river islands -->
      <path d="M 35,-10 C 120,65 215,155 310,275 C 405,395 495,500 585,635" fill="none" stroke="var(--map-water-edge)" stroke-width="52" stroke-linecap="round" />
      <path d="M 35,-10 C 120,65 215,155 310,275 C 405,395 495,500 585,635" fill="none" stroke="var(--map-water)" stroke-width="46" stroke-linecap="round" />
      <!-- Cù lao Lục Sĩ Thành & Cù lao An Thạnh islands -->
      <ellipse cx="205" cy="120" rx="22" ry="42" transform="rotate(-38 205 120)" fill="var(--map-greenery)" stroke="var(--map-water-edge)" stroke-width="2" />
      <ellipse cx="485" cy="530" rx="26" ry="58" transform="rotate(-36 485 530)" fill="var(--map-greenery)" stroke="var(--map-water-edge)" stroke-width="2" />

      <!-- SÔNG CỔ CHIÊN (Cổ Chiên River) -->
      <path d="M 730,-10 C 820,85 910,175 985,295 C 1055,405 1110,515 1175,635" fill="none" stroke="var(--map-water-edge)" stroke-width="48" stroke-linecap="round" />
      <path d="M 730,-10 C 820,85 910,175 985,295 C 1055,405 1110,515 1175,635" fill="none" stroke="var(--map-water)" stroke-width="42" stroke-linecap="round" />
      <!-- Cù lao Hòa Minh & Long Hòa islands -->
      <ellipse cx="942" cy="200" rx="24" ry="48" transform="rotate(-32 942 200)" fill="var(--map-greenery)" stroke="var(--map-water-edge)" stroke-width="2" />
      <ellipse cx="1045" cy="340" rx="22" ry="44" transform="rotate(-28 1045 340)" fill="var(--map-greenery)" stroke="var(--map-water-edge)" stroke-width="2" />

      <!-- Sea / Estuary bottom-right -->
      <path d="M 1060,620 C 1090,545 1140,485 1210,440 L 1210,630 Z" fill="var(--map-water)" opacity="0.85" />

      <!-- Provincial Boundary Dashed Line (VĨNH LONG / CẦN THƠ) -->
      <path d="M 45,0 C 130,75 225,165 315,275 C 410,395 495,500 578,630" fill="none" stroke="#80868b" stroke-width="1.2" stroke-dasharray="5 5" opacity="0.55" />
      <text x="315" y="218" transform="rotate(49 315 218)" font-size="11" font-weight="700" letter-spacing="2" fill="#5f6368" opacity="0.78">VĨNH LONG</text>
      <text x="275" y="242" transform="rotate(49 275 242)" font-size="11" font-weight="700" letter-spacing="2" fill="#5f6368" opacity="0.78">CẦN THƠ</text>

      <!-- Curved River Names -->
      <text font-size="11" font-style="italic" font-weight="600" fill="${riverTextColor}" opacity="0.9">
        <textPath href="#hau-river-label-path" startOffset="46%">Sông Hậu (Hậu River)</textPath>
      </text>
      <text font-size="11" font-style="italic" font-weight="600" fill="${riverTextColor}" opacity="0.9">
        <textPath href="#co-chien-label-path" startOffset="30%">Sông Cổ Chiên (Cổ Chiên River)</textPath>
      </text>

      <!-- CT01 Yellow Expressway (Top-left Cần Thơ - Mỹ Thuận) -->
      <path d="M 0,185 L 155,75 L 220,0" fill="none" stroke="var(--road-highway-border)" stroke-width="10" stroke-linecap="round" />
      <path d="M 0,185 L 155,75 L 220,0" fill="none" stroke="var(--road-highway)" stroke-width="6.5" stroke-linecap="round" />
      <g transform="translate(82, 128)">
        <rect x="-17" y="-8" width="34" height="16" rx="3" fill="#fbbc04" stroke="#b06000" stroke-width="0.9" />
        <text x="0" y="3.5" text-anchor="middle" font-size="9" font-weight="700" fill="#202124">CT01</text>
      </g>
    `;

    // Secondary Rural Roads
    SEC_ROADS.forEach(([x1, y1, x2, y2]) => {
      svgHtml += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--road-border)" stroke-width="4.5" stroke-linecap="round" opacity="0.75" />`;
      svgHtml += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--road-base)" stroke-width="2.5" stroke-linecap="round" opacity="0.9" />`;
    });

    // 1. Render Primary Highway Graph Edges + Google Maps Route
    EDGES.forEach((e, idx) => {
      const A = NODES[e.a];
      const B = NODES[e.b];
      const edgeKey = [Math.min(e.a, e.b), Math.max(e.a, e.b)].join("-");
      const isRoute = routeEdgeSet.has(edgeKey);

      let trafficColor = "var(--road-base)";
      if (AppState.showTraffic) {
        if (e.t >= 1.75) trafficColor = "var(--status-red)";
        else if (e.t >= 1.25) trafficColor = "var(--status-amber)";
        else trafficColor = "var(--status-green)";
      }

      // Highway casing & inner asphalt
      svgHtml += `<line x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}" stroke="${isRoute ? '#1254b5' : 'var(--road-border)'}" stroke-width="${isRoute ? 12 : 7.5}" stroke-linecap="round" />`;
      svgHtml += `<line x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}" stroke="${isRoute ? '#669df6' : trafficColor}" stroke-width="${isRoute ? 8 : 5}" stroke-linecap="round" />`;

      if (isRoute) {
        svgHtml += `
          <line x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}" stroke="#1a73e8" stroke-width="6" stroke-linecap="round" filter="url(#route-glow)">
            <animate attributeName="stroke-dasharray" values="14,8; 8,14; 14,8" dur="1.8s" repeatCount="indefinite" />
          </line>
        `;
      }

      // Highway Blue Shields (QL54, QL53, QL60, DT911...) or distance badge on active route
      const midX = (A.x + B.x) / 2;
      const midY = (A.y + B.y) / 2;
      if (isRoute) {
        const wText = AppState.weightMode === 'd' ? `${e.km} km` : `${f1(e.km * e.t)}`;
        svgHtml += `
          <g transform="translate(${midX}, ${midY})">
            <rect x="-20" y="-9" width="40" height="18" rx="9" fill="#ffffff" stroke="#1a73e8" stroke-width="1.4" filter="url(#map-pin-shadow)" />
            <text x="0" y="3.5" text-anchor="middle" font-size="9" font-weight="700" fill="#1a73e8">${wText}</text>
          </g>
        `;
      } else if (idx % 2 === 0 || e.code.startsWith("QL")) {
        const isQL = e.code.startsWith("QL");
        const w = e.code.length * 5.6 + 8;
        svgHtml += `
          <g transform="translate(${midX}, ${midY})">
            <rect x="${-w / 2}" y="-7.5" width="${w}" height="15" rx="3" fill="${isQL ? '#2b7de9' : '#1e66b0'}" stroke="#ffffff" stroke-width="1" />
            <text x="0" y="3" text-anchor="middle" font-size="8.5" font-weight="700" fill="#ffffff">${e.code}</text>
          </g>
        `;
      }
    });

    // Minor Google Maps Town Labels (clean halo typography, no clutter boxes)
    MINOR_PLACES.forEach(([label, lx, ly]) => {
      svgHtml += `
        <text x="${lx}" y="${ly}" text-anchor="middle" font-size="10" font-weight="500"
          fill="${placeColor}" style="paint-order:stroke;stroke:${haloColor};stroke-width:3px;stroke-linejoin:round;" pointer-events="none">${label}</text>
      `;
    });

    // 2. Render Graph Nodes & EV Charging Pins
    NODES.forEach((n, idx) => {
      const isSelectedDest = activeRoute && activeRoute.id === idx;
      svgHtml += `<g class="map-node" data-node-id="${idx}" tabindex="0" role="button" aria-label="${n.name}">`;

      if (n.type === "s") {
        const st = STATIONS[idx];
        const stats = getStationSlotStats(st);
        const routeData = computed.allResults.find((r) => r.id === idx);

        let pinBg = "var(--status-green)";
        let badgeText = `${stats.free}/${stats.total} trống`;
        let badgeBg = "var(--status-green)";

        if (!stats.isAvailable) {
          pinBg = "var(--status-red)";
          badgeText = "ĐÃ ĐẦY";
          badgeBg = "var(--status-red)";
        } else if (routeData && !routeData.inRange) {
          pinBg = "var(--status-amber)";
          badgeText = "Ngoài tầm";
          badgeBg = "var(--status-amber)";
        }

        if (isSelectedDest) {
          svgHtml += `
            <circle cx="${n.x}" cy="${n.y - 12}" r="24" fill="none" stroke="var(--primary)" stroke-width="2.5" stroke-dasharray="5 4">
              <animateTransform attributeName="transform" type="rotate" from="0 ${n.x} ${n.y - 12}" to="360 ${n.x} ${n.y - 12}" dur="8s" repeatCount="indefinite"/>
            </circle>
          `;
        }

        svgHtml += `
          <path d="M ${n.x} ${n.y + 4} C ${n.x - 13} ${n.y - 9} ${n.x - 15} ${n.y - 26} ${n.x} ${n.y - 26} C ${n.x + 15} ${n.y - 26} ${n.x + 13} ${n.y - 9} ${n.x} ${n.y + 4} Z" fill="${pinBg}" filter="url(#map-pin-shadow)" />
          <circle cx="${n.x}" cy="${n.y - 15}" r="8.5" fill="#ffffff" />
          <text x="${n.x}" y="${n.y - 11.5}" text-anchor="middle" font-size="11" font-weight="bold" fill="${pinBg}">⚡</text>
          <g transform="translate(${n.x}, ${n.y - 34})">
            <rect x="-31" y="-8.5" width="62" height="16" rx="8" fill="${badgeBg}" filter="url(#map-pin-shadow)" />
            <text x="0" y="3" text-anchor="middle" font-size="8.5" font-weight="700" fill="#ffffff">${badgeText}</text>
          </g>
        `;
      } else if (n.type === "l") {
        svgHtml += `
          <circle cx="${n.x}" cy="${n.y}" r="8" fill="#ea4335" stroke="#ffffff" stroke-width="2" filter="url(#map-pin-shadow)" />
          <circle cx="${n.x}" cy="${n.y}" r="2.8" fill="#ffffff" />
        `;
      } else {
        svgHtml += `
          <circle cx="${n.x}" cy="${n.y}" r="5.5" fill="#ffffff" stroke="#70757a" stroke-width="2" />
        `;
      }

      const labelY = n.type === "s" ? n.y + 17 : n.y + 18;
      svgHtml += `
        <text x="${n.x}" y="${labelY}" text-anchor="middle" font-size="${n.type === 's' ? 11 : 10.5}" font-weight="700"
          fill="${nodeLabelColor}" style="paint-order:stroke;stroke:${haloColor};stroke-width:3.5px;stroke-linejoin:round;">${n.name}</text>
      `;

      svgHtml += `</g>`;
    });

    // 3. Render Vehicle Position Marker (Google Maps Blue Dot Puck)
    const curP = NODES[AppState.currentNode];
    const vehIcon = getCurrentVehicle().icon;
    svgHtml += `
      <g id="vehicle-marker" transform="translate(${curP.x}, ${curP.y})" pointer-events="none">
        <circle r="20" fill="rgba(26, 115, 232, 0.22)">
          <animate attributeName="r" values="16;24;16" dur="2s" repeatCount="indefinite"/>
          <animate attributeName="opacity" values="0.85;0.25;0.85" dur="2s" repeatCount="indefinite"/>
        </circle>
        <circle r="12" fill="var(--primary)" stroke="#ffffff" stroke-width="2.5" filter="url(#map-pin-shadow)"/>
        <text x="0" y="4" text-anchor="middle" font-size="10">${vehIcon}</text>
      </g>
    `;

    svg.innerHTML = svgHtml;
    updateSvgViewBox();
  }

  // Update SVG viewBox attribute based on zoom and pan state
  function updateSvgViewBox() {
    const svg = $("gmap-svg");
    const { x, y, w, h } = AppState.viewBox;
    svg.setAttribute("viewBox", `${x} ${y} ${w} ${h}`);
  }

  // =========================================================================
  // 6. UI UPDATES & DOM CONTROLLERS
  // =========================================================================

  function updateUI() {
    const computed = computeAllRoutes();
    AppState.activeRoute = computed.activeRoute;

    // 1. Render Map
    renderMap(computed);

    // 2. Update Top Search & Header Chips
    $("mini-bat-val").textContent = `${Math.round(AppState.batteryPct)}%`;
    const batMini = $("mini-battery-indicator");
    batMini.className = "battery-chip-mini" + (AppState.batteryPct < 20 ? " low" : AppState.batteryPct < 40 ? " warn" : "");
    $("veh-badge-icon").textContent = getCurrentVehicle().icon;

    // 3. Update Route Summary Card (Tab 1)
    const selectOrigin = $("select-start-node");
    selectOrigin.innerHTML = NODES.map((n, i) => `<option value="${i}" ${i === AppState.currentNode ? 'selected' : ''}>${n.name}</option>`).join("");

    const destStation = computed.activeRoute ? computed.activeRoute.station : null;
    if (destStation) {
      $("dest-station-name").textContent = destStation.name;
      $("metric-dist").textContent = f1(computed.activeRoute.km);
      $("metric-time").textContent = `${computed.activeRoute.estMinutes}`;
      $("metric-bat-left").textContent = `${computed.activeRoute.arrivalBattery}%`;

      const slotStats = getStationSlotStats(destStation);
      $("metric-slots").textContent = `${slotStats.free}/${slotStats.total}`;
      const slotCard = $("metric-slot-card");
      if (slotStats.free > 0) {
        $("metric-slot-status").textContent = "Còn chỗ trống";
        slotCard.style.color = "var(--status-green)";
      } else {
        $("metric-slot-status").textContent = "HẾT CHỖ";
        slotCard.style.color = "var(--status-red)";
      }

      // Check alert warning
      const alertBox = $("route-alert-box");
      if (computed.activeRoute.reason) {
        alertBox.classList.remove("hidden");
        $("route-alert-text").textContent = computed.activeRoute.reason;
      } else if (AppState.batteryPct < 20) {
        alertBox.classList.remove("hidden");
        $("route-alert-text").textContent = "Cảnh báo: Pin yếu (< 20%)! Hãy sạc ngay.";
      } else {
        alertBox.classList.add("hidden");
      }

      // Turn-by-turn directions preview
      const turnSteps = generateTurnInstructions(computed.activeRoute.path);
      const stepsList = $("turn-steps-list");
      stepsList.innerHTML = turnSteps.map((st, idx) => `
        <div class="step-row">
          <div class="step-num">${idx + 1}</div>
          <div class="step-content">
            <div class="step-text">${st.text}</div>
            <div class="step-sub">${st.sub}</div>
          </div>
        </div>
      `).join("");
      $("alg-badge-name").textContent = AppState.algorithm === 'a' ? "Thuật toán A*" : "Thuật toán Dijkstra";
    }

    // 4. Update Stations List (Tab 2)
    $("tab-stations-count").textContent = Object.keys(STATIONS).length;
    const cardsContainer = $("station-cards-container");
    cardsContainer.innerHTML = computed.allResults.map((r) => {
      const st = r.station;
      const stats = r.slotStats;
      const isSelected = computed.activeRoute && computed.activeRoute.id === r.id;

      let badgeCls = "badge-green";
      let badgeLabel = `🟢 ${stats.free}/${stats.total} cổng trống`;
      if (!stats.isAvailable) {
        badgeCls = "badge-red";
        badgeLabel = `🔴 ĐÃ ĐẦY (${stats.occupied}/${stats.total})`;
      } else if (!r.inRange) {
        badgeCls = "badge-amber";
        badgeLabel = `⚠️ Vượt tầm pin`;
      }

      return `
        <div class="station-card-item ${isSelected ? 'selected' : ''} ${r.reason ? 'unreachable' : ''}" data-station-id="${st.id}">
          <div class="st-card-header">
            <div>
              <div class="st-card-title">${st.name}</div>
              <div class="st-card-type">${st.address} · ⚡ ${st.kw} kW</div>
            </div>
            <span class="badge-pill ${badgeCls}">${badgeLabel}</span>
          </div>
          <div class="st-card-info-row">
            <span>Khoảng cách: <strong>${f1(r.km)} km</strong></span>
            <span>Pin khi đến: <strong>${r.arrivalBattery}%</strong></span>
            <span>Ước tính: <strong>${r.estMinutes} phút</strong></span>
          </div>
          ${r.reason ? `<div style="font-size: 11px; color: var(--status-red); font-weight: 600;">Lưu ý: ${r.reason}</div>` : ''}
          <div class="st-card-actions">
            <button type="button" class="btn-small primary btn-route-to" data-id="${st.id}">Chỉ đường</button>
            <button type="button" class="btn-small btn-manage-slots" data-id="${st.id}">Quản lý trụ sạc (${stats.free} trống)</button>
          </div>
        </div>
      `;
    }).join("");

    // 5. Update Battery Tab (Tab 3)
    $("bat-display-pct").textContent = `${Math.round(AppState.batteryPct)}%`;
    $("bat-slider").value = Math.round(AppState.batteryPct);
    const fillEl = $("bat-fill");
    fillEl.style.width = `${AppState.batteryPct}%`;
    fillEl.style.background = AppState.batteryPct < 20 ? "var(--status-red)" : AppState.batteryPct < 40 ? "var(--status-amber)" : "var(--status-green)";
    $("bat-range-display").innerHTML = `Tầm hoạt động ước tính: <strong>${f1(getRangeRemaining())} km</strong> (Pin đầy đi được ${getCurrentVehicle().maxRange} km)`;

    // 6. Update Algorithm Stats (Tab 4)
    if (computed.benchmarkStats) {
      $("stat-dijkstra-nodes").textContent = `${computed.benchmarkStats.dijkstraVisited} đỉnh`;
      $("stat-astar-nodes").textContent = `${computed.benchmarkStats.astarVisited} đỉnh (nhanh hơn)`;
    }
    $("stat-start-name").textContent = NODES[AppState.currentNode].name;
    $("chip-mode-text").textContent = AppState.weightMode === 'd' ? "Khoảng cách" : "Kẹt xe (Traffic)";
  }

  // Toast Notification System
  function showToast(msg, duration = 2800) {
    const container = $("toast-container");
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.innerHTML = `<span>⚡</span><span>${msg}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(-10px)";
      toast.style.transition = "all 0.3s ease";
      setTimeout(() => toast.remove(), 300);
    }, duration);
  }

  // =========================================================================
  // 7. SLOT MANAGEMENT MODAL (Cập nhật trụ sạc Trống / Đầy)
  // =========================================================================

  let currentModalStationId = null;

  function openSlotModal(stationId) {
    currentModalStationId = stationId;
    const st = STATIONS[stationId];
    if (!st) return;

    $("modal-slot-title").textContent = `Quản lý trụ sạc: ${st.name}`;
    $("modal-slot-subtitle").textContent = `${st.address} · Tổng ${st.slots.length} cổng sạc`;

    renderSlotCardsInModal(st);
    $("modal-station-slots").classList.remove("hidden");
  }

  function renderSlotCardsInModal(st) {
    const container = $("modal-slots-container");
    container.innerHTML = st.slots.map((slot) => {
      let statusLabel = "🟢 Trống (Sẵn sàng)";
      let cls = "free";
      if (slot.status === "occupied") {
        statusLabel = `🔴 Đang sạc (${slot.car || "Có xe"})`;
        cls = "occupied";
      } else if (slot.status === "maintenance") {
        statusLabel = "⚠️ Đang bảo trì";
        cls = "maintenance";
      }

      return `
        <div class="slot-item-card ${cls}" data-slot-id="${slot.id}">
          <div class="slot-num-title">
            <span>Cổng #${slot.id}</span>
            <span>⚡ ${slot.kw} kW</span>
          </div>
          <div class="slot-status-label">${statusLabel}</div>
          <small style="font-size: 10px; color: var(--text-tertiary);">Nhấp để chuyển trạng thái</small>
        </div>
      `;
    }).join("");
  }

  function toggleSlotStatus(slotId) {
    if (!currentModalStationId) return;
    const st = STATIONS[currentModalStationId];
    const slot = st.slots.find((s) => s.id === slotId);
    if (!slot) return;

    // Cycle: free -> occupied -> maintenance -> free
    if (slot.status === "free") {
      slot.status = "occupied";
      slot.car = "Xe điện vừa vào sạc";
      showToast(`Đã cập nhật: Cổng #${slot.id} đang có xe sạc`);
    } else if (slot.status === "occupied") {
      slot.status = "maintenance";
      delete slot.car;
      showToast(`Đã chuyển Cổng #${slot.id} sang chế độ bảo trì`);
    } else {
      slot.status = "free";
      delete slot.car;
      showToast(`Đã giải phóng: Cổng #${slot.id} hiện đang TRỐNG`);
    }

    renderSlotCardsInModal(st);
    updateUI();
  }

  function setAllSlots(status) {
    if (!currentModalStationId) return;
    const st = STATIONS[currentModalStationId];
    st.slots.forEach((s) => {
      s.status = status;
      if (status === "occupied") s.car = "Đã đầy chỗ";
      else delete s.car;
    });
    renderSlotCardsInModal(st);
    updateUI();
    showToast(status === "free" ? `Đã đặt tất cả cổng tại ${st.name} thành TRỐNG` : `Đã báo trạm ${st.name} ĐẦY`);
  }

  // =========================================================================
  // 8. GOOGLE MAPS NAVIGATION MODE (Animated Driving & Real-time Battery Drain)
  // =========================================================================

  function startNavigation() {
    const route = AppState.activeRoute;
    if (!route || !route.path || route.path.length < 2) {
      showToast("Không tìm thấy đường đi khả dụng!");
      return;
    }

    if (route.reason) {
      showToast(`Không thể bắt đầu: ${route.reason}`);
      return;
    }

    // Prepare Turn-by-Turn Steps
    const turnSteps = generateTurnInstructions(route.path);
    AppState.navigation.active = true;
    AppState.navigation.currentStepIndex = 0;

    // Show Google Maps Green Nav HUD
    $("nav-hud").classList.remove("hidden");
    $("gmap-topbar").style.display = "none";
    if (window.innerWidth < 768 || document.body.classList.contains("phone-preview-mode")) {
      $("bottom-sheet").style.height = "140px";
      syncMobileOverlayBottom(140);
    }

    // Setup coordinates points for vehicle motion
    const points = route.path.map((idx) => NODES[idx]);
    const totalKm = route.km;
    const startBat = AppState.batteryPct;
    const arrivalBat = route.arrivalBattery;

    $("nav-eta").textContent = `${route.estMinutes}`;
    $("nav-dist").textContent = f1(totalKm);
    $("nav-arrival-bat").textContent = `${arrivalBat}%`;
    $("nav-main-action").textContent = turnSteps[1] ? turnSteps[1].text : `Đi thẳng đến ${NODES[route.path[1]].name}`;
    $("nav-sub-action").textContent = turnSteps[1] ? turnSteps[1].sub : `Hướng về ${route.station.name}`;

    // Animation variables
    let currentSegment = 0;
    let segProgress = 0;
    const baseDuration = Math.max(3000, totalKm * 900); // Duration proportional to distance
    let startTime = null;

    function stepAnimation(timestamp) {
      if (!AppState.navigation.active) return;
      if (!startTime) startTime = timestamp;

      const elapsed = (timestamp - startTime) * AppState.navigation.speed;
      const progress = Math.min(1.0, elapsed / baseDuration);

      // Smooth vehicle progress along line segments
      const numSegments = points.length - 1;
      const overallT = progress * numSegments;
      const segIndex = Math.min(numSegments - 1, Math.floor(overallT));
      const segT = overallT - segIndex;

      const pA = points[segIndex];
      const pB = points[segIndex + 1];

      const curX = pA.x + (pB.x - pA.x) * segT;
      const curY = pA.y + (pB.y - pA.y) * segT;

      // Update vehicle marker on map
      const vehEl = $("vehicle-marker");
      if (vehEl) {
        vehEl.setAttribute("transform", `translate(${curX}, ${curY})`);
      }

      // Smooth battery drain proportional to progress
      const curBat = startBat - (startBat - arrivalBat) * progress;
      AppState.batteryPct = Math.max(0, curBat);
      $("mini-bat-val").textContent = `${Math.round(AppState.batteryPct)}%`;

      // Update remaining distance and ETA
      const remainKm = Math.max(0, totalKm * (1 - progress));
      $("nav-dist").textContent = f1(remainKm);
      $("nav-eta").textContent = `${Math.ceil(remainKm * 2.2)}`;

      // Update HUD instruction when moving to next segment
      if (segIndex > currentSegment) {
        currentSegment = segIndex;
        const step = turnSteps[currentSegment + 1] || turnSteps[turnSteps.length - 1];
        $("nav-main-action").textContent = step.text;
        $("nav-sub-action").textContent = step.sub;
      }

      if (progress < 1.0) {
        AppState.navigation.animId = requestAnimationFrame(stepAnimation);
      } else {
        // Arrived at destination!
        finishNavigation(route.id);
      }
    }

    AppState.navigation.animId = requestAnimationFrame(stepAnimation);
  }

  function syncMobileOverlayBottom(sheetH) {
    const isMobile = window.innerWidth < 768 || document.body.classList.contains("phone-preview-mode");
    const layers = $("gmap-layers-wrap");
    const controls = document.querySelector(".floating-controls");
    const wm = document.querySelector(".gmap-watermark");
    if (!isMobile || sheetH === null) {
      if (layers) layers.style.bottom = "";
      if (controls) controls.style.bottom = "";
      if (wm) wm.style.bottom = "";
      return;
    }
    if (layers) layers.style.bottom = `${sheetH + 14}px`;
    if (controls) controls.style.bottom = `${sheetH + 14}px`;
    if (wm) wm.style.bottom = `${sheetH + 8}px`;
  }

  function stopNavigation() {
    AppState.navigation.active = false;
    if (AppState.navigation.animId) {
      cancelAnimationFrame(AppState.navigation.animId);
      AppState.navigation.animId = null;
    }
    $("nav-hud").classList.add("hidden");
    $("gmap-topbar").style.display = "flex";
    const isMobile = window.innerWidth < 768 || document.body.classList.contains("phone-preview-mode");
    $("bottom-sheet").style.height = isMobile ? "290px" : "";
    syncMobileOverlayBottom(isMobile ? 290 : null);
    updateUI();
  }

  function finishNavigation(destinationNodeId) {
    stopNavigation();
    AppState.currentNode = destinationNodeId;
    updateUI();

    const st = STATIONS[destinationNodeId];
    if (st) {
      // Open Fast Charging Modal!
      openChargingSimulator(st);
    } else {
      showToast(`🏁 Bạn đã đến ${NODES[destinationNodeId].name}!`);
    }
  }

  // =========================================================================
  // 9. CHARGING SIMULATOR MODAL (Cắm sạc pin siêu tốc)
  // =========================================================================

  function openChargingSimulator(station) {
    const modal = $("modal-charging");
    $("charge-kw-val").textContent = `${station.kw} kW`;
    $("charging-live-pct").textContent = `${Math.round(AppState.batteryPct)}%`;
    $("charging-status-text").textContent = `Đang kết nối cổng sạc siêu nhanh tại ${station.name}...`;

    modal.classList.remove("hidden");

    let currentBat = AppState.batteryPct;
    const targetBat = 100;
    const chargeInterval = setInterval(() => {
      if (currentBat < targetBat) {
        currentBat = Math.min(100, currentBat + 3);
        AppState.batteryPct = currentBat;
        $("charging-live-pct").textContent = `${Math.round(currentBat)}%`;
        const kwhAdded = ((currentBat - AppState.batteryPct) / 100) * getCurrentVehicle().capacityKwh;
        $("charge-kwh-val").textContent = `+${f1(kwhAdded + 24)} kWh`;
      } else {
        clearInterval(chargeInterval);
        $("charging-status-text").textContent = "⚡ Pin đã được nạp đầy 100%! Sẵn sàng lăn bánh.";
        showToast("🔋 Đã sạc đầy pin 100%!");
        updateUI();
      }
    }, 120);

    $("btn-finish-charge").onclick = () => {
      clearInterval(chargeInterval);
      modal.classList.add("hidden");
      AppState.batteryPct = 100;
      updateUI();
      showToast("Đã rút sạc! Bạn có thể tiếp tục hành trình.");
    };
  }

  // =========================================================================
  // 10. REAL-TIME IOT RANDOM SIMULATION (Xe vào/ra trạm sạc)
  // =========================================================================

  function toggleLiveSimulation() {
    AppState.liveSimActive = !AppState.liveSimActive;
    const dot = $("live-dot");
    const fab = $("fab-live-sim");

    if (AppState.liveSimActive) {
      fab.style.background = "var(--primary-light)";
      dot.style.display = "block";
      showToast("Đã bật mô phỏng IoT: Xe ra/vào trạm ngẫu nhiên");

      AppState.simTimer = setInterval(() => {
        // Randomly pick a station
        const sKeys = Object.keys(STATIONS);
        const randKey = sKeys[Math.floor(Math.random() * sKeys.length)];
        const st = STATIONS[randKey];
        const randSlot = st.slots[Math.floor(Math.random() * st.slots.length)];

        if (randSlot.status === "free") {
          randSlot.status = "occupied";
          randSlot.car = "Xe điện vừa vào sạc";
          showToast(`🚗 Xe vừa vào sạc tại ${st.name} (Cổng #${randSlot.id})`);
        } else if (randSlot.status === "occupied") {
          randSlot.status = "free";
          delete randSlot.car;
          showToast(`⚡ Cổng #${randSlot.id} tại ${st.name} vừa TRỐNG!`);
        }
        updateUI();
      }, 7000);
    } else {
      fab.style.background = "var(--surface)";
      dot.style.display = "none";
      if (AppState.simTimer) clearInterval(AppState.simTimer);
      AppState.simTimer = null;
      showToast("Đã dừng mô phỏng IoT.");
    }
  }

  // =========================================================================
  // 11. MAP INTERACTIONS: PAN, ZOOM & TOUCH GESTURES
  // =========================================================================

  function setupMapInteractions() {
    const container = $("map-container");

    // Recenter View on Current Vehicle
    function recenterOnVehicle() {
      const cur = NODES[AppState.currentNode];
      const w = 640;
      const h = 360;
      AppState.viewBox = {
        x: Math.max(0, Math.min(MAP_W - w, cur.x - w / 2)),
        y: Math.max(0, Math.min(MAP_H - h, cur.y - h / 2)),
        w,
        h
      };
      updateSvgViewBox();
      showToast(`Đã định vị tâm bản đồ về ${cur.name}`);
    }

    // Zoom Helpers
    function zoom(factor) {
      const vb = AppState.viewBox;
      const newW = Math.max(380, Math.min(MAP_W, vb.w * factor));
      const newH = Math.max(210, Math.min(MAP_H, vb.h * factor));
      const dx = (vb.w - newW) / 2;
      const dy = (vb.h - newH) / 2;
      AppState.viewBox = {
        x: Math.max(0, Math.min(MAP_W - newW, vb.x + dx)),
        y: Math.max(0, Math.min(MAP_H - newH, vb.y + dy)),
        w: newW,
        h: newH
      };
      updateSvgViewBox();
    }

    $("fab-recenter").addEventListener("click", recenterOnVehicle);
    $("fab-zoom-in").addEventListener("click", () => zoom(0.8));
    $("fab-zoom-out").addEventListener("click", () => zoom(1.25));

    // Mouse Drag to Pan
    container.addEventListener("mousedown", (e) => {
      AppState.isDragging = true;
      AppState.dragStart = { x: e.clientX, y: e.clientY };
    });

    window.addEventListener("mousemove", (e) => {
      if (!AppState.isDragging) return;
      const dx = ((e.clientX - AppState.dragStart.x) * AppState.viewBox.w) / container.clientWidth;
      const dy = ((e.clientY - AppState.dragStart.y) * AppState.viewBox.h) / container.clientHeight;
      AppState.viewBox.x = Math.max(0, Math.min(MAP_W - AppState.viewBox.w, AppState.viewBox.x - dx));
      AppState.viewBox.y = Math.max(0, Math.min(MAP_H - AppState.viewBox.h, AppState.viewBox.y - dy));
      AppState.dragStart = { x: e.clientX, y: e.clientY };
      updateSvgViewBox();
    });

    window.addEventListener("mouseup", () => {
      AppState.isDragging = false;
    });

    // Mouse Scroll Wheel Zoom
    container.addEventListener("wheel", (e) => {
      e.preventDefault();
      zoom(e.deltaY > 0 ? 1.15 : 0.85);
    }, { passive: false });

    // Touch Drag & Pinch-to-Zoom for Mobile Devices
    container.addEventListener("touchstart", (e) => {
      if (e.touches.length === 1) {
        AppState.isDragging = true;
        AppState.dragStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      } else if (e.touches.length === 2) {
        AppState.isDragging = false;
        AppState.touchDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
      }
    }, { passive: true });

    container.addEventListener("touchmove", (e) => {
      if (e.touches.length === 1 && AppState.isDragging) {
        const dx = ((e.touches[0].clientX - AppState.dragStart.x) * AppState.viewBox.w) / container.clientWidth;
        const dy = ((e.touches[0].clientY - AppState.dragStart.y) * AppState.viewBox.h) / container.clientHeight;
        AppState.viewBox.x = Math.max(0, Math.min(MAP_W - AppState.viewBox.w, AppState.viewBox.x - dx));
        AppState.viewBox.y = Math.max(0, Math.min(MAP_H - AppState.viewBox.h, AppState.viewBox.y - dy));
        AppState.dragStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        updateSvgViewBox();
      } else if (e.touches.length === 2) {
        const newDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        if (AppState.touchDist > 0) {
          const factor = AppState.touchDist / newDist;
          zoom(factor);
        }
        AppState.touchDist = newDist;
      }
    }, { passive: true });

    container.addEventListener("touchend", () => {
      AppState.isDragging = false;
      AppState.touchDist = 0;
    });

    // Click on Map Node to select starting point or inspect station
    $("gmap-svg").addEventListener("click", (e) => {
      const nodeEl = e.target.closest("[data-node-id]");
      if (nodeEl) {
        const nId = Number(nodeEl.dataset.nodeId);
        if (NODES[nId].type === "s") {
          // If clicked station: open slot management or pin station
          AppState.selectedStationId = nId;
          openSlotModal(nId);
        } else {
          // If clicked other node: set as vehicle location!
          AppState.currentNode = nId;
          AppState.selectedStationId = null;
          showToast(`🚗 Đã đặt vị trí xe tại: ${NODES[nId].name}`);
        }
        updateUI();
      }
    });
  }

  // =========================================================================
  // 12. BOTTOM SHEET DRAWER & EVENT HANDLERS
  // =========================================================================

  function setupEventHandlers() {
    // Tab switching in Bottom Sheet
    document.querySelectorAll(".sheet-tab").forEach((tabBtn) => {
      tabBtn.addEventListener("click", () => {
        const tabKey = tabBtn.dataset.tab;
        document.querySelectorAll(".sheet-tab").forEach((b) => b.classList.remove("active"));
        document.querySelectorAll(".tab-pane").forEach((p) => p.classList.remove("active"));
        tabBtn.classList.add("active");
        const targetPane = $(`tab-pane-${tabKey}`);
        if (targetPane) targetPane.classList.add("active");
      });
    });

    // Mobile Bottom Sheet Drag Handle (Touch swipe to expand/collapse)
    const sheet = $("bottom-sheet");
    const dragArea = $("sheet-drag-area");
    let sheetStartY = 0;
    let sheetStartH = 290;

    dragArea.addEventListener("touchstart", (e) => {
      sheetStartY = e.touches[0].clientY;
      sheetStartH = sheet.clientHeight;
    }, { passive: true });

    dragArea.addEventListener("touchmove", (e) => {
      const deltaY = sheetStartY - e.touches[0].clientY;
      const newHeight = Math.max(130, Math.min(window.innerHeight * 0.86, sheetStartH + deltaY));
      sheet.style.height = `${newHeight}px`;
      syncMobileOverlayBottom(newHeight);
    }, { passive: true });

    // Google Maps Layers Button & Popover (Mặc định / Vệ tinh / Giao thông)
    const layersBtn = $("btn-layers-toggle");
    const layersPopover = $("layers-popover");
    if (layersBtn && layersPopover) {
      layersBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        layersPopover.classList.toggle("hidden");
      });
      document.addEventListener("click", (e) => {
        if (!e.target.closest("#gmap-layers-wrap")) {
          layersPopover.classList.add("hidden");
        }
      });
      layersPopover.querySelectorAll(".layer-opt-btn[data-layer]").forEach((btn) => {
        btn.addEventListener("click", () => {
          AppState.mapLayer = btn.dataset.layer;
          document.body.classList.toggle("map-layer-satellite", AppState.mapLayer === "satellite");
          layersPopover.querySelectorAll(".layer-opt-btn[data-layer]").forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          updateUI();
          showToast(AppState.mapLayer === "satellite" ? "Đã chuyển sang bản đồ Vệ tinh" : "Đã chuyển về bản đồ Mặc định");
        });
      });
      const trafficOpt = $("layer-opt-traffic");
      if (trafficOpt) {
        trafficOpt.addEventListener("click", () => {
          AppState.showTraffic = !AppState.showTraffic;
          trafficOpt.classList.toggle("active", AppState.showTraffic);
          $("fab-traffic").style.background = AppState.showTraffic ? "var(--primary-light)" : "var(--surface)";
          updateUI();
          showToast(AppState.showTraffic ? "Đã bật lớp giao thông" : "Đã tắt lớp giao thông");
        });
      }
    }

    // Desktop Sidebar Collapse Toggle (Google Maps Drawer)
    const collapseBtn = $("btn-collapse-sidebar");
    if (collapseBtn) {
      collapseBtn.addEventListener("click", () => {
        document.body.classList.toggle("sidebar-collapsed");
      });
    }

    // Filter Chips
    document.querySelectorAll(".filter-chip[data-filter]").forEach((chip) => {
      chip.addEventListener("click", () => {
        document.querySelectorAll(".filter-chip[data-filter]").forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
        AppState.activeFilter = chip.dataset.filter;
        AppState.selectedStationId = null;
        updateUI();
      });
    });

    // Toggle Edge Weight Mode (Khoảng cách vs Chi phí giao thông)
    $("chip-mode-toggle").addEventListener("click", () => {
      AppState.weightMode = AppState.weightMode === 'd' ? 'c' : 'd';
      $("select-weight-mode").value = AppState.weightMode;
      updateUI();
      showToast(AppState.weightMode === 'd' ? "Trọng số: Khoảng cách ngắn nhất (km)" : "Trọng số: Tính thêm kẹt xe & giao thông");
    });

    // Select start node dropdown
    $("select-start-node").addEventListener("change", (e) => {
      AppState.currentNode = Number(e.target.value);
      AppState.selectedStationId = null;
      updateUI();
    });

    // Search input
    $("station-search").addEventListener("input", (e) => {
      const q = e.target.value.toLowerCase().trim();
      if (!q) return;
      const matchIdx = NODES.findIndex((n) => n.name.toLowerCase().includes(q) || n.desc.toLowerCase().includes(q));
      if (matchIdx !== -1) {
        if (NODES[matchIdx].type === "s") {
          AppState.selectedStationId = matchIdx;
        } else {
          AppState.currentNode = matchIdx;
        }
        updateUI();
      }
    });

    // Start Navigation Button
    $("btn-start-nav").addEventListener("click", startNavigation);
    $("nav-btn-close").addEventListener("click", stopNavigation);
    $("nav-btn-stop").addEventListener("click", stopNavigation);

    // Speed toggle button (1x, 2x, 4x)
    $("nav-btn-speed").addEventListener("click", () => {
      AppState.navigation.speed = AppState.navigation.speed === 1 ? 2 : AppState.navigation.speed === 2 ? 4 : 1;
      $("nav-btn-speed").textContent = `${AppState.navigation.speed}x`;
    });

    // Vehicle Type Switch
    document.querySelectorAll("input[name='veh-radio']").forEach((radio) => {
      radio.addEventListener("change", (e) => {
        AppState.vehicleType = e.target.value;
        updateUI();
        showToast(`Đã chuyển phương tiện sang: ${getCurrentVehicle().name}`);
      });
    });

    // Battery Slider & Preset Pills
    $("bat-slider").addEventListener("input", (e) => {
      AppState.batteryPct = Number(e.target.value);
      updateUI();
    });

    document.querySelectorAll(".preset-pill").forEach((pill) => {
      pill.addEventListener("click", () => {
        AppState.batteryPct = Number(pill.dataset.pct);
        updateUI();
        showToast(`Đã đặt mức pin thành ${AppState.batteryPct}%`);
      });
    });

    // Quick recharge button
    $("btn-quick-recharge").addEventListener("click", () => {
      AppState.batteryPct = 100;
      updateUI();
      showToast("⚡ Đã nạp đầy pin 100%!");
    });

    // Algorithm & Weight selects (Settings Tab)
    $("select-algorithm").addEventListener("change", (e) => {
      AppState.algorithm = e.target.value;
      updateUI();
      showToast(AppState.algorithm === 'a' ? "Đã chuyển sang thuật toán A*" : "Đã chuyển sang thuật toán Dijkstra");
    });

    $("select-weight-mode").addEventListener("change", (e) => {
      AppState.weightMode = e.target.value;
      updateUI();
    });

    // Traffic Layer Toggle (FAB)
    $("fab-traffic").addEventListener("click", () => {
      AppState.showTraffic = !AppState.showTraffic;
      $("fab-traffic").style.background = AppState.showTraffic ? "var(--primary-light)" : "var(--surface)";
      updateUI();
      showToast(AppState.showTraffic ? "Đã bật lớp hiển thị giao thông (Kẹt xe)" : "Đã tắt lớp giao thông");
    });

    // IoT simulation toggle
    $("fab-live-sim").addEventListener("click", toggleLiveSimulation);
    $("btn-open-add-sim").addEventListener("click", toggleLiveSimulation);

    // Stations tab card click handlers
    $("station-cards-container").addEventListener("click", (e) => {
      const manageBtn = e.target.closest(".btn-manage-slots");
      const routeBtn = e.target.closest(".btn-route-to");
      const card = e.target.closest(".station-card-item");

      if (manageBtn) {
        const sId = Number(manageBtn.dataset.id);
        openSlotModal(sId);
      } else if (routeBtn) {
        const sId = Number(routeBtn.dataset.id);
        AppState.selectedStationId = sId;
        updateUI();
        startNavigation();
      } else if (card) {
        const sId = Number(card.dataset.stationId);
        AppState.selectedStationId = sId;
        updateUI();
      }
    });

    // View slots button on Tab 1
    $("btn-view-slots").addEventListener("click", () => {
      if (AppState.activeRoute && AppState.activeRoute.id) {
        openSlotModal(AppState.activeRoute.id);
      }
    });

    // Slot Modal Actions
    $("modal-slots-container").addEventListener("click", (e) => {
      const slotCard = e.target.closest("[data-slot-id]");
      if (slotCard) {
        toggleSlotStatus(Number(slotCard.dataset.slotId));
      }
    });

    $("btn-batch-free").addEventListener("click", () => setAllSlots("free"));
    $("btn-batch-full").addEventListener("click", () => setAllSlots("occupied"));

    $("modal-slot-close").addEventListener("click", () => {
      $("modal-station-slots").classList.add("hidden");
    });
    $("modal-slot-cancel").addEventListener("click", () => {
      $("modal-station-slots").classList.add("hidden");
    });
    $("modal-slot-apply-nav").addEventListener("click", () => {
      $("modal-station-slots").classList.add("hidden");
      startNavigation();
    });

    // Guide Modal
    const guideModal = $("modal-guide");
    $("btn-menu-guide").addEventListener("click", () => guideModal.classList.remove("hidden"));
    $("btn-open-user-guide").addEventListener("click", () => guideModal.classList.remove("hidden"));
    $("modal-guide-close").addEventListener("click", () => guideModal.classList.add("hidden"));
    $("btn-guide-got-it").addEventListener("click", () => guideModal.classList.add("hidden"));

    // Quick battery button
    $("btn-quick-battery").addEventListener("click", () => {
      const batTab = document.querySelector(".sheet-tab[data-tab='battery']");
      if (batTab) batTab.click();
    });

    // Quick vehicle button
    $("btn-quick-vehicle").addEventListener("click", () => {
      AppState.vehicleType = AppState.vehicleType === 'car' ? 'robot' : 'car';
      const rad = document.querySelector(`input[name='veh-radio'][value='${AppState.vehicleType}']`);
      if (rad) rad.checked = true;
      updateUI();
      showToast(`Đã chuyển phương tiện sang: ${getCurrentVehicle().name}`);
    });

    // Mobile Connect & QR Modal
    const mobileModal = $("modal-mobile-connect");
    const openMobileModal = () => {
      mobileModal.classList.remove("hidden");
      loadAndRenderMobileQR();
    };
    $("btn-mobile-connect").addEventListener("click", openMobileModal);
    $("btn-settings-mobile").addEventListener("click", openMobileModal);
    $("modal-mobile-close").addEventListener("click", () => mobileModal.classList.add("hidden"));
    const copyTextToClipboard = (text) => {
      const fallbackCopy = () => {
        const input = $("mobile-url-display");
        if (input && typeof input.select === "function") {
          input.focus();
          input.select();
          input.setSelectionRange(0, 99999);
        }
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        ta.setSelectionRange(0, 99999);
        let ok = false;
        try { ok = document.execCommand("copy"); } catch (e) {}
        ta.remove();
        showToast(ok ? "Đã sao chép link: " + text : "Hãy nhấn Ctrl+C để sao chép: " + text);
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text)
          .then(() => showToast("Đã sao chép link: " + text))
          .catch(fallbackCopy);
      } else {
        fallbackCopy();
      }
    };

    $("btn-copy-mobile-url").addEventListener("click", () => {
      const url = $("mobile-url-display").value || $("mobile-url-display").textContent;
      copyTextToClipboard(url);
    });
    $("mobile-url-display").addEventListener("click", function () {
      this.select();
      if (this.setSelectionRange) this.setSelectionRange(0, 99999);
    });
    $("btn-toggle-phone-frame").addEventListener("click", () => {
      document.body.classList.toggle("phone-preview-mode");
      const active = document.body.classList.contains("phone-preview-mode");
      $("bottom-sheet").style.height = "";
      syncMobileOverlayBottom(null);
      $("btn-toggle-phone-frame").textContent = active ? "💻 Thoát giả lập ĐT" : "📱 Giả lập ĐT tại đây";
      mobileModal.classList.add("hidden");
      showToast(active ? "Đã bật chế độ màn hình điện thoại (393×852)" : "Đã trở về chế độ màn hình thường");
    });
    $("btn-export-single-html").addEventListener("click", exportStandaloneHtml);

    // Reset All Button
    $("btn-reset-all").addEventListener("click", () => {
      STATIONS = createDefaultStations();
      AppState.currentNode = 5;
      AppState.batteryPct = 45;
      AppState.vehicleType = 'car';
      AppState.selectedStationId = null;
      AppState.algorithm = 'a';
      AppState.weightMode = 'd';
      AppState.activeFilter = 'all';
      AppState.mapLayer = 'default';
      AppState.showTraffic = false;
      AppState.viewBox = { x: 0, y: 0, w: MAP_W, h: MAP_H };
      document.body.classList.remove("map-layer-satellite");
      document.querySelector("input[name='veh-radio'][value='car']").checked = true;
      $("select-algorithm").value = 'a';
      $("select-weight-mode").value = 'd';
      document.querySelectorAll(".filter-chip[data-filter]").forEach((c) => c.classList.remove("active"));
      document.querySelector(".filter-chip[data-filter='all']").classList.add("active");
      updateUI();
      showToast("Đã khôi phục cài đặt gốc.");
    });
  }

  // =========================================================================
  // 12B. BUILT-IN OFFLINE QR GENERATOR FOR MOBILE CONNECT
  // =========================================================================

  function drawOfflineQR(canvas, text) {
    const GF_EXP = new Uint8Array(512), GF_LOG = new Uint8Array(256);
    let x = 1;
    for (let i = 0; i < 255; i++) { GF_EXP[i] = x; GF_LOG[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11d; }
    for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
    const gfMul = (a, b) => (a === 0 || b === 0) ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
    const rsPoly = (deg) => {
      let p = [1];
      for (let i = 0; i < deg; i++) {
        const n = new Array(p.length + 1).fill(0), r = GF_EXP[i];
        for (let j = 0; j < p.length; j++) { n[j] ^= p[j]; n[j + 1] ^= gfMul(p[j], r); }
        p = n;
      }
      return p;
    };
    const bytes = new TextEncoder().encode(text);
    const DATA_CW = 55, EC_CW = 15, bits = [];
    const push = (v, l) => { for (let i = l - 1; i >= 0; i--) bits.push((v >> i) & 1); };
    push(0b0100, 4); push(bytes.length, 8); bytes.forEach((b) => push(b, 8));
    for (let i = 0; i < 4 && bits.length < DATA_CW * 8; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);
    const data = new Uint8Array(DATA_CW);
    for (let i = 0; i < bits.length / 8; i++) {
      let b = 0; for (let j = 0; j < 8; j++) b = (b << 1) | bits[i * 8 + j]; data[i] = b;
    }
    let idx = bits.length / 8, p = 0;
    while (idx < DATA_CW) data[idx++] = [0xec, 0x11][p++ % 2];
    const gen = rsPoly(EC_CW), res = new Uint8Array(DATA_CW + EC_CW);
    res.set(data);
    for (let i = 0; i < DATA_CW; i++) {
      const c = res[i]; if (c) for (let j = 0; j < gen.length; j++) res[i + j] ^= gfMul(gen[j], c);
    }
    const allBits = [];
    for (let i = 0; i < DATA_CW; i++) for (let k = 7; k >= 0; k--) allBits.push((data[i] >> k) & 1);
    for (let i = DATA_CW; i < res.length; i++) for (let k = 7; k >= 0; k--) allBits.push((res[i] >> k) & 1);
    for (let i = 0; i < 7; i++) allBits.push(0);

    const size = 29, mat = Array.from({ length: size }, () => new Int8Array(size).fill(-1));
    const isF = Array.from({ length: size }, () => new Uint8Array(size));
    const setM = (r, c, v) => { if (r >= 0 && r < size && c >= 0 && c < size) { mat[r][c] = v; isF[r][c] = 1; } };
    const finder = (r0, c0) => {
      for (let dr = -1; dr <= 7; dr++) for (let dc = -1; dc <= 7; dc++) {
        const r = r0 + dr, c = c0 + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const inO = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const onB = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const inI = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setM(r, c, (inO && (onB || inI)) ? 1 : 0);
      }
    };
    finder(0, 0); finder(0, size - 7); finder(size - 7, 0);
    for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) {
      setM(22 + dr, 22 + dc, (Math.abs(dr) === 2 || Math.abs(dc) === 2 || (!dr && !dc)) ? 1 : 0);
    }
    for (let i = 8; i < size - 8; i++) {
      if (!isF[6][i]) setM(6, i, i % 2 === 0 ? 1 : 0);
      if (!isF[i][6]) setM(i, 6, i % 2 === 0 ? 1 : 0);
    }
    setM(21, 8, 1);
    for (let i = 0; i < 9; i++) { isF[8][i] = 1; isF[i][8] = 1; }
    for (let i = size - 8; i < size; i++) { isF[8][i] = 1; isF[i][8] = 1; }

    let bi = 0, dir = -1;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let step = 0; step < size; step++) {
        const r = dir === -1 ? size - 1 - step : step;
        for (let j = 0; j < 2; j++) { const c = right - j; if (!isF[r][c]) mat[r][c] = allBits[bi++] || 0; }
      }
      dir = -dir;
    }

    const FMT = [0x77c4, 0x72f3, 0x7daa, 0x789d, 0x662f, 0x6318, 0x6c41, 0x6976];
    const masks = [
      (r, c) => (r + c) % 2 === 0, (r, c) => r % 2 === 0, (r, c) => c % 3 === 0, (r, c) => (r + c) % 3 === 0,
      (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
      (r, c) => ((r * c) % 2 + (r * c) % 3) === 0,
      (r, c) => (((r * c) % 2 + (r * c) % 3) % 2) === 0,
      (r, c) => (((r + c) % 2 + (r * c) % 3) % 2) === 0
    ];
    let best = mat, bestS = Infinity;
    for (let m = 0; m < 8; m++) {
      const t = mat.map((row, r) => row.map((v, c) => (!isF[r][c] && masks[m](r, c)) ? v ^ 1 : v));
      const fmt = FMT[m];
      for (let i = 0; i < 15; i++) {
        const b = (fmt >> i) & 1;
        if (i < 6) t[i][8] = b; else if (i < 8) t[i + 1][8] = b; else t[size - 15 + i][8] = b;
        if (i < 8) t[8][size - 1 - i] = b; else if (i < 9) t[8][15 - i] = b; else t[8][14 - i] = b;
      }
      let s = 0;
      for (let r = 0; r < size; r++) {
        let run = 1;
        for (let c = 1; c < size; c++) { if (t[r][c] === t[r][c - 1]) { run++; if (run === 5) s += 3; else if (run > 5) s++; } else run = 1; }
      }
      if (s < bestS) { bestS = s; best = t; }
    }

    const ctx = canvas.getContext("2d"), px = canvas.width, total = size + 8, sc = px / total;
    ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, px, px);
    ctx.fillStyle = "#111827";
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
      if (best[r][c] === 1) {
        const x0 = Math.floor((c + 4) * sc), y0 = Math.floor((r + 4) * sc);
        ctx.fillRect(x0, y0, Math.ceil((c + 5) * sc) - x0, Math.ceil((r + 5) * sc) - y0);
      }
    }
  }

  function loadAndRenderMobileQR() {
    const canvas = $("app-qr-canvas");
    const urlDisplay = $("mobile-url-display");
    const urlStatus = $("mobile-url-status");
    const ipRow = $("mobile-ip-row");
    const ipSelect = $("mobile-ip-select");
    const host = location.hostname;

    const applyUrl = (ip, port) => {
      const targetUrl = `http://${ip}:${port}`;
      urlDisplay.value = targetUrl;
      drawOfflineQR(canvas, targetUrl);
    };

    const handleServerData = (data) => {
      const ips = (data && data.ips && data.ips.length) ? data.ips : [];
      if (urlStatus) urlStatus.classList.add("hidden");
      if (ips.length > 1) {
        ipRow.classList.remove("hidden");
        ipSelect.innerHTML = ips.map((i) => `<option value="${i.address}">${i.name} (${i.address})</option>`).join("");
        ipSelect.onchange = () => applyUrl(ipSelect.value, data.port || 8080);
      } else {
        ipRow.classList.add("hidden");
      }
      if (ips.length) {
        applyUrl(ips[0].address, data.port || 8080);
      } else {
        applyUrl(host || "localhost", data.port || 8080);
      }
    };

    if (window.__SERVER_DATA__) {
      handleServerData(window.__SERVER_DATA__);
      return;
    }

    fetch('/api/ip')
      .then((r) => { if (!r.ok) throw new Error('no api'); return r.json(); })
      .catch(() => fetch('http://localhost:8080/api/ip').then((r) => r.json()))
      .catch(() => fetch('http://127.0.0.1:8080/api/ip').then((r) => r.json()))
      .then(handleServerData)
      .catch(() => {
        ipRow.classList.add("hidden");
        if (host && host !== "localhost" && host !== "127.0.0.1") {
          if (urlStatus) urlStatus.classList.add("hidden");
          applyUrl(host, location.port || 8080);
        } else {
          applyUrl("localhost", 8080);
          if (urlStatus) {
            urlStatus.textContent = "Đang chạy offline — hãy mở chay-web.bat để lấy link IP Wi-Fi cho điện thoại.";
            urlStatus.classList.remove("hidden");
          }
        }
      });
  }

  async function exportStandaloneHtml() {
    try {
      const [htmlText, cssText, jsText] = await Promise.all([
        fetch('index.html').then((r) => r.text()),
        fetch('style.css').then((r) => r.text()),
        fetch('script.js').then((r) => r.text())
      ]);
      const bundled = htmlText
        .replace('<link rel="stylesheet" href="style.css">', () => `<style>\n${cssText}\n</style>`)
        .replace('<script src="script.js"></scr' + 'ipt>', () => `<script>\n${jsText}\n</scr` + `ipt>`);
      const blob = new Blob([bundled], { type: 'text/html;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'ev-maps-dien-thoai.html';
      a.click();
      URL.revokeObjectURL(a.href);
      showToast("Đã xuất file ev-maps-dien-thoai.html để gửi sang điện thoại!");
    } catch (err) {
      showToast("Hãy mở qua http://localhost:8080 (chay-web.bat) để xuất 1 file HTML.");
    }
  }

  // =========================================================================
  // 13. APP INITIALIZATION
  // =========================================================================

  function init() {
    setupMapInteractions();
    setupEventHandlers();
    updateUI();
    showToast("Chào mừng đến với EV Maps! Chạm vào trạm hoặc đỉnh để bắt đầu.");
  }

  // Start when DOM is loaded
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

})();
