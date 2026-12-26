// Desenha a grade de pisos dos Seletores de vizinhança, ponto a ponto como no jogo.

export interface Tile {
	x: number;
	y: number;
}

const OUTLINE = "#fefefe";
const BORDER = "#000";
const FREE = { tile: "#323232", line: "#060606" };
const TAKEN = { tile: "#0065cb", line: "#000d1b" };
const ROOT = { tile: "#fff", line: "#222" };

/** Cada piso tem 16 x 8 pontos. Em volta da grade há 4 linhas de borda. */
const TOP = 4;

export const keyOf = ({ x, y }: Tile) => `${x},${y}`;

/** Desenha os pisos de `-radius` a `radius`. `taken` tem os pisos em azul. */
export function drawFloor(canvas: HTMLCanvasElement, radius: number, taken: Set<string>, root: Tile) {
	const size = radius * 2 + 1;
	canvas.width = 16 * size + 14;
	canvas.height = 8 * size + 9;
	const context = canvas.getContext("2d")!;
	const center = canvas.width / 2;

	const diamond = (half: number, color: string) => {
		context.fillStyle = color;
		for (let row = -half; row <= half; row++) {
			const width = 2 * (half - Math.abs(row)) + 1;
			context.fillRect(center - width, TOP + 4 * size + row, width * 2, 1);
		}
	};
	/** Linhas de um piso, com a largura de cada uma. */
	const eachRow = (tile: Tile, draw: (left: number, top: number, width: number) => void) => {
		const x = center + 8 * (tile.x - tile.y);
		const y = TOP + 4 * (tile.x + tile.y + 2 * radius);
		for (let row = 0; row <= 8; row++) {
			const width = 4 * Math.min(row, 8 - row) + 2;
			draw(x - width / 2, y + row, width);
		}
	};
	const drawLines = (tile: Tile, color: string) => {
		context.fillStyle = color;
		eachRow(tile, (left, top, width) => {
			context.fillRect(left, top, 2, 1);
			context.fillRect(left + width - 2, top, 2, 1);
		});
	};
	const fill = (tile: Tile, color: string) => {
		context.fillStyle = color;
		eachRow(tile, (left, top, width) => context.fillRect(left + 2, top, width - 4, 1));
	};

	diamond(4 * size + 4, OUTLINE);
	diamond(4 * size + 3, BORDER);
	diamond(4 * size, FREE.line);
	const tiles = Array.from({ length: size * size }, (_, index) => ({
		x: Math.floor(index / size) - radius,
		y: (index % size) - radius,
	}));
	for (const tile of tiles) fill(tile, taken.has(keyOf(tile)) ? TAKEN.tile : FREE.tile);
	for (const tile of tiles) if (taken.has(keyOf(tile))) drawLines(tile, TAKEN.line);

	if (Math.max(Math.abs(root.x), Math.abs(root.y)) > radius) return;
	drawLines(root, ROOT.line);
	context.fillStyle = ROOT.tile;
	eachRow(root, (left, top, width) => {
		if (width < 6) return;
		context.fillRect(left + 2, top, 2, 1);
		context.fillRect(left + width - 4, top, 2, 1);
	});
}

/** Piso que fica embaixo do ponteiro. */
export function tileAt(canvas: HTMLCanvasElement, radius: number, event: PointerEvent): Tile {
	const box = canvas.getBoundingClientRect();
	const scale = canvas.width / box.width;
	const x = ((event.clientX - box.left) * scale - canvas.width / 2) / 16;
	const y = ((event.clientY - box.top) * scale - TOP) / 8;
	return { x: Math.floor(y + x) - radius, y: Math.floor(y - x) - radius };
}

/** Pisos entre dois pontos do arrasto, para o traço não ter falhas. */
export function tilesBetween(from: Tile, to: Tile): Tile[] {
	const steps = Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y));
	return Array.from({ length: steps }, (_, index) => ({
		x: Math.round(from.x + ((to.x - from.x) * (index + 1)) / steps),
		y: Math.round(from.y + ((to.y - from.y) * (index + 1)) / steps),
	}));
}
