// Conta da "Visualização de nível/exp" do Sistema de Aumento de Nível, igual à do jogo.

/** Campos de cada modo, na ordem da janela: Linear, Exponencial e Entrada manual. */
export interface LevelFields {
	mode: number;
	numbers: number[];
	text: string;
}

/** Linhas "nível=experiência". Uma linha fora de ordem invalida todas, como no jogo. */
function readLevels(text: string) {
	const levels: [level: number, xp: number][] = [[1, 0]];
	for (const line of text.split("\n")) {
		if (!line.includes("=")) continue;
		const [level, xp] = line.split("=").map((part) => Math.trunc(Number(part)));
		const [lastLevel, lastXp] = levels.at(-1)!;
		if (level <= lastLevel || xp <= lastXp) return null;
		levels.push([level, xp]);
	}
	return levels;
}

/** Experiência para chegar a um nível, ou `null` quando ele não existe. */
export function xpForLevel(level: number, { mode, numbers, text }: LevelFields): number | null {
	if (mode === 0) {
		const [step, max] = numbers;
		return level > max ? null : step * (level - 1);
	}
	if (mode === 1) {
		const [first, factor, max] = numbers;
		const rate = factor / 100;
		// `| 0` repete o limite de 32 bits do jogo, que faz números muito grandes darem a volta.
		return level > max ? null : (first * (((1 + rate) ** (level - 1) - 1 + 1e-9) / rate)) | 0;
	}
	const levels = readLevels(text);
	const next = levels?.findIndex(([known]) => known >= level) ?? -1;
	if (!levels || next < 0) return null;
	if (levels[next][0] === level) return levels[next][1];
	const [[lowLevel, lowXp], [highLevel, highXp]] = [levels[next - 1], levels[next]];
	return lowXp + Math.trunc(((highXp - lowXp) / (highLevel - lowLevel)) * (level - lowLevel));
}
