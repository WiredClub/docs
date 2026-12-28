/** Temas das janelas de Wired, na ordem do jogo. O jogo ainda não traduziu os nomes. */
export const WIRED_THEMES = [
	{ id: "holidays", name: "Holidays" },
	{ id: "light", name: "Light" },
	{ id: "dark", name: "Dark" },
	{ id: "midnight", name: "Midnight" },
	{ id: "twilight", name: "Twilight" },
	{ id: "forest", name: "Forest" },
	{ id: "rose", name: "Rose" },
	{ id: "frost", name: "Frost" },
	{ id: "crimson", name: "Crimson" },
];

/** Chave do `localStorage` onde fica a escolha, que vale para todas as páginas. */
export const WIRED_THEME_KEY = "wired_window_theme";

/**
 * Tema de quem ainda não escolheu um. É o padrão do jogo: Holidays em dezembro e até
 * 6 de janeiro, e Midnight no resto do ano.
 */
export function defaultWiredTheme(today = new Date()) {
	const month = today.getUTCMonth();
	return month === 11 || (month === 0 && today.getUTCDate() <= 6) ? "holidays" : "midnight";
}
