// Teclas da Interface Wired: Teclado, com a posição de cada uma. As medidas usam a largura de uma tecla.

/** Tecla reservada para levar o foco à barra de bate-papo. */
export const CHAT_KEY = "t";

/** Com as teclas WASD associadas às setas, cada letra mostra a seleção da seta dela. */
export const ARROW_OF: Record<string, string> = { w: "up", a: "left", s: "down", d: "right" };

const ROWS = [
	{ start: 0, names: [..."1234567890"] },
	{ start: 0.5, names: [..."qwertyuiop"] },
	{ start: 0.75, names: [..."asdfghjkl", "enter"] },
	{ start: 1.25, names: [..."zxcvbnm"] },
	{ start: 2.5, names: ["space"] },
];
const ARROWS = [
	{ name: "up", label: "Seta para cima", x: 9.5, row: 3 },
	{ name: "left", label: "Seta para a esquerda", x: 8.5, row: 4 },
	{ name: "down", label: "Seta para baixo", x: 9.5, row: 4 },
	{ name: "right", label: "Seta para a direita", x: 10.5, row: 4 },
];
const WIDTHS: Record<string, number> = { enter: 2, space: 5 };
const LABELS: Record<string, string> = { enter: "Enter", space: "Space" };

export const KEYBOARD = [
	...ROWS.flatMap(({ start, names }, row) =>
		names.map((name, index) => ({
			name,
			label: LABELS[name] ?? name.toUpperCase(),
			x: start + index,
			row,
			width: WIDTHS[name] ?? 1,
			arrow: false,
			selected: name === "space",
		})),
	),
	...ARROWS.map((key) => ({ ...key, width: 1, arrow: true, selected: true })),
];
