/**
 * Contour lines of an invented landscape, as an SVG: the "map" behind page
 * heads. Written to src/assets/topo.svg by scripts/build-topo.mjs and used as
 * a CSS mask, so the lines take whatever colour the band they sit in gives them. Square, so that scaled to
 * cover a wide band or a tall one on a phone, the lines keep about their size.
 */
type Point = [number, number];

interface Options {
	width?: number;
	height?: number;
	/** Same seed, same map: every build draws identical lines */
	seed?: number;
	levels?: number;
	/** Grid spacing the landscape is sampled at, in SVG units */
	cell?: number;
}

/** mulberry32: a small seeded random number generator */
function randomFrom(seed: number): () => number {
	let state = seed >>> 0;
	return () => {
		state = (state + 0x6d2b79f5) >>> 0;
		let t = state;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

export function topoSvg({
	width = 1200,
	height = 1200,
	seed = 7,
	levels = 20,
	cell = 12,
}: Options = {}): string {
	const random = randomFrom(seed);
	// Hills and a few hollows, as overlapping bumps
	const bumps = Array.from({ length: 12 }, () => ({
		x: random() * width,
		y: random() * height,
		rx: (0.05 + random() * 0.2) * width,
		ry: (0.08 + random() * 0.3) * height,
		h: (random() < 0.3 ? -0.7 : 1) * (0.3 + random()),
	}));
	const elevation = (x: number, y: number) =>
		bumps.reduce(
			(sum, bump) =>
				sum +
				bump.h *
					Math.exp(
						-(((x - bump.x) / bump.rx) ** 2 + ((y - bump.y) / bump.ry) ** 2),
					),
			0,
		);

	const cols = Math.ceil(width / cell) + 1;
	const rows = Math.ceil(height / cell) + 1;
	const grid: number[][] = [];
	let min = Infinity;
	let max = -Infinity;
	for (let j = 0; j < rows; j++) {
		const row: number[] = [];
		for (let i = 0; i < cols; i++) {
			const value = elevation(i * cell, j * cell);
			row.push(value);
			min = Math.min(min, value);
			max = Math.max(max, value);
		}
		grid.push(row);
	}

	let d = "";
	for (let k = 1; k <= levels; k++) {
		const level = min + ((max - min) * k) / (levels + 1);
		for (const line of contourLines(grid, level, cell)) d += curve(line);
	}

	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMidYMid slice"><path d="${d}" fill="none" stroke="#000" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

/** Marching squares: the lines where the landscape crosses `level` */
function contourLines(
	grid: number[][],
	level: number,
	cell: number,
): Point[][] {
	const points = new Map<string, Point>();

	// A crossing is named after the grid edge it lies on, so the two cells that
	// share an edge produce the same name and their segments can be joined.
	function crossing(id: string, a: Point, va: number, b: Point, vb: number) {
		if (!points.has(id)) {
			const t = (level - va) / (vb - va);
			points.set(id, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
		}
		return id;
	}
	const top = (i: number, j: number) =>
		crossing(
			`h${i},${j}`,
			[i * cell, j * cell],
			grid[j][i],
			[(i + 1) * cell, j * cell],
			grid[j][i + 1],
		);
	const left = (i: number, j: number) =>
		crossing(
			`v${i},${j}`,
			[i * cell, j * cell],
			grid[j][i],
			[i * cell, (j + 1) * cell],
			grid[j + 1][i],
		);

	const segments: [string, string][] = [];
	for (let j = 0; j < grid.length - 1; j++) {
		for (let i = 0; i < grid[0].length - 1; i++) {
			const above = (value: number) => (value >= level ? 1 : 0);
			const corners =
				above(grid[j][i]) * 8 +
				above(grid[j][i + 1]) * 4 +
				above(grid[j + 1][i + 1]) * 2 +
				above(grid[j + 1][i]);
			const t = () => top(i, j);
			const b = () => top(i, j + 1);
			const l = () => left(i, j);
			const r = () => left(i + 1, j);
			switch (corners) {
				case 1:
				case 14:
					segments.push([l(), b()]);
					break;
				case 2:
				case 13:
					segments.push([b(), r()]);
					break;
				case 3:
				case 12:
					segments.push([l(), r()]);
					break;
				case 4:
				case 11:
					segments.push([t(), r()]);
					break;
				case 6:
				case 9:
					segments.push([t(), b()]);
					break;
				case 7:
				case 8:
					segments.push([l(), t()]);
					break;
				case 5:
					segments.push([l(), t()], [b(), r()]);
					break;
				case 10:
					segments.push([l(), b()], [t(), r()]);
					break;
			}
		}
	}

	// Join segments that share a crossing into lines
	const byCrossing = new Map<string, number[]>();
	segments.forEach((segment, index) => {
		for (const id of segment) {
			byCrossing.set(id, [...(byCrossing.get(id) ?? []), index]);
		}
	});
	const used = new Uint8Array(segments.length);
	const extend = (ids: string[]) => {
		for (;;) {
			const end = ids.at(-1)!;
			const next = byCrossing.get(end)!.find((index) => !used[index]);
			if (next === undefined) return ids;
			used[next] = 1;
			const [a, b] = segments[next];
			ids.push(a === end ? b : a);
		}
	};
	const lines: Point[][] = [];
	segments.forEach(([a, b], index) => {
		if (used[index]) return;
		used[index] = 1;
		const ids = [...extend([a]).reverse(), ...extend([a, b]).slice(1)];
		lines.push(ids.map((id) => points.get(id)!));
	});
	return lines;
}

/** Douglas-Peucker: drop points within `tolerance` of the line through their neighbours */
function simplify(points: Point[], tolerance: number): Point[] {
	if (points.length < 3) return points;
	const [ax, ay] = points[0];
	const [bx, by] = points.at(-1)!;
	if (ax === bx && ay === by) {
		// A closed loop: split it at its farthest point and simplify each half
		let far = 1;
		points.forEach(([x, y], i) => {
			if (
				Math.hypot(x - ax, y - ay) >
				Math.hypot(points[far][0] - ax, points[far][1] - ay)
			)
				far = i;
		});
		return [
			...simplify(points.slice(0, far + 1), tolerance),
			...simplify(points.slice(far), tolerance).slice(1),
		];
	}
	const length = Math.hypot(bx - ax, by - ay);
	let worst = 0;
	let index = 0;
	for (let i = 1; i < points.length - 1; i++) {
		const [px, py] = points[i];
		const distance =
			Math.abs((by - ay) * px - (bx - ax) * py + bx * ay - by * ax) / length;
		if (distance > worst) {
			worst = distance;
			index = i;
		}
	}
	if (worst <= tolerance) return [points[0], points.at(-1)!];
	return [
		...simplify(points.slice(0, index + 1), tolerance),
		...simplify(points.slice(index), tolerance).slice(1),
	];
}

/** Path data that rounds the corners: a curve through each midpoint */
function curve(line: Point[]): string {
	const points = simplify(line, 1.2).map(([x, y]) => [
		Math.round(x),
		Math.round(y),
	]);
	if (points.length < 2) return "";
	let d = `M${points[0][0]} ${points[0][1]}`;
	for (let i = 1; i < points.length - 1; i++) {
		const [x, y] = points[i];
		const [nx, ny] = points[i + 1];
		d += `Q${x} ${y} ${Math.round((x + nx) / 2)} ${Math.round((y + ny) / 2)}`;
	}
	const [lx, ly] = points.at(-1)!;
	return `${d}L${lx} ${ly}`;
}
