// Partes que se repetem em janelas de mais de uma categoria.

import type { SectionOf, SourceKey, SourceSection, WiredOption, WiredSection } from "./types";

/** Fontes em que o jogador escolhe mobis no quarto e a lista que cada uma usa. */
export const PICK_LISTS: Record<SourceKey, 1 | 2> = { "furni.100": 1, "furni.110": 1, "furni.101": 2 };
export const MAX_PICKED_FURNI = 20;

export const FURNI_SOURCES = ["furni.0", "furni.100", "furni.101", "furni.200", "furni.201"];
export const USER_SOURCES = ["users.0", "users.200", "users.201"];
export const VARIABLE_SOURCES = {
	furni: FURNI_SOURCES,
	user: USER_SOURCES,
	global: ["global"],
	context: ["context"],
};
/** Fontes do painel que escolhe uma variável no lugar de um número. */
export const REFERENCE_SOURCES = {
	sources: VARIABLE_SOURCES,
	initial: { furni: "furni.200", user: "users.200" },
};

/** Fontes das janelas com uma lista só de mobis escolhidos. */
export const SINGLE_PICK_SOURCES = ["furni.0", "furni.100", "furni.200", "furni.201"];
export const PICKED_FURNI: SourceSection = {
	kind: "source",
	title: "wiredfurni.params.sources.furni.title",
	sources: SINGLE_PICK_SOURCES,
	initial: "furni.100",
};
export const USERS: SourceSection = {
	kind: "source",
	title: "wiredfurni.params.sources.users.title",
	sources: USER_SOURCES,
};

/** Título da fonte que pede as Torres da Rede Wired. */
export const LINK_TOWER = "wiredfurni.params.link.endpoints";
/** Baús, com o botão de escolher mobis ao lado do título. */
export const CHESTS: SourceSection = {
	kind: "source",
	title: "wiredfurni.params.sources.furni.title.chests",
	sources: FURNI_SOURCES,
	initial: "furni.100",
};

export const BOTS: SourceSection = {
	kind: "source",
	title: "wiredfurni.params.sources.users.title.bots",
	sources: ["users.0", "users.100", "users.200", "users.201"],
	initial: "users.100",
};

/** Opções numeradas de uma lista, como `wiredfurni.params.click_settings.user.0`. */
export const numbered = (key: string, ids: number[]): WiredOption[] =>
	ids.map((id) => ({ id: String(id), key: `wiredfurni.params.${key}.${id}` }));

export const handItems = (ids: number[]): WiredOption[] => ids.map((id) => ({ id: String(id), key: `handitem${id}` }));
/** Item de mão, com o botão que copia o do avatar. O Suco vem escolhido. */
export const HAND_ITEM: WiredSection = {
	kind: "select",
	title: "wiredfurni.params.handitem",
	options: handItems([0, 2, 5, 7, 8, 9, 10, 27]),
	initial: 1,
	copy: "wiredfurni.params.capture.handitem",
};

/** Comparação de um valor. O jogo mostra só os símbolos, sem texto oficial. */
export const VALUE_COMPARISON: SectionOf<"choice"> = {
	kind: "choice",
	title: "wiredfurni.params.comparison_selection",
	options: [
		{ text: ">", label: "Maior que" },
		{ text: "≥", label: "Maior ou igual a" },
		{ text: "=", label: "Igual a" },
		{ text: "≤", label: "Menor ou igual a" },
		{ text: "<", label: "Menor que" },
		{ text: "≠", label: "Diferente de" },
	],
	columns: 6,
};

/** Habbo, mascote ou bot. */
export const USER_TYPE: WiredSection = {
	kind: "choice",
	title: "wiredfurni.params.usertype",
	options: [1, 2, 4].map((id) => `wiredfurni.params.usertype.${id}`),
};

/** O grupo do quarto ou um dos grupos do usuário. "Wired Club" é um exemplo. */
export const GROUP: WiredSection = {
	kind: "choice",
	title: "wiredfurni.params.groupselection",
	options: [
		"wiredfurni.params.grouptype.0",
		{
			key: "wiredfurni.params.grouptype.1",
			field: {
				kind: "select",
				placeholder: "wiredfurni.tooltip.group",
				options: [{ id: "example", text: "Wired Club" }],
			},
		},
	],
};

/** Nome do bot que o Wired procura no quarto. */
export const BOT_NAME: SectionOf<"text"> = {
	kind: "text",
	title: "wiredfurni.params.bot.name",
	tooltip: "wiredfurni.tooltip.bot.name",
	maxLength: 32,
};

export const TEAMS: SectionOf<"choice"> = {
	kind: "choice",
	title: "wiredfurni.params.team",
	options: [1, 2, 3, 4].map((id) => `wiredfurni.params.team.${id}`),
	columns: 2,
};

/** As oito direções, na ordem do jogo. */
export const DIRECTIONS = [
	"Seta para cima e para a direita",
	"Seta para a direita",
	"Seta para baixo e para a direita",
	"Seta para baixo",
	"Seta para baixo e para a esquerda",
	"Seta para a esquerda",
	"Seta para cima e para a esquerda",
	"Seta para cima",
].map((label, index) => ({ icon: `move-${index}`, label }));

/** As quatro equipes e, antes delas, uma opção que ocupa a linha toda. */
export const teamsAnd = (key: string): WiredSection => ({ ...TEAMS, options: [{ key, wide: true }, ...TEAMS.options] });
export const ANY_TEAM = teamsAnd("wiredfurni.params.team.any");

/** Os fusos horários que a lista do jogo mostra, com o que vem escolhido primeiro. */
const TIME_ZONES = [
	"Europe/Lisbon",
	...["Acre", "DeNoronha", "East", "West"].map((name) => `Brazil/${name}`),
	...["Lagos", "Luanda"].map((name) => `Africa/${name}`),
	...[
		"Araguaina",
		"Bahia",
		"Belem",
		"Boa_Vista",
		"Campo_Grande",
		"Cuiaba",
		"Eirunepe",
		"Fortaleza",
		"Maceio",
		"Manaus",
		"Noronha",
		"Porto_Acre",
		"Porto_Velho",
		"Recife",
		"Rio_Branco",
		"Santarem",
		"Sao_Paulo",
	].map((name) => `America/${name}`),
	...["Azores", "Madeira"].map((name) => `Atlantic/${name}`),
];
export const TIME_ZONE: WiredSection = {
	kind: "select",
	title: "wiredfurni.params.time.timezone_selection",
	options: TIME_ZONES.map((text) => ({ id: text, text })),
};

// O jogo não tem um texto oficial para esta ação.
const ACTION_67 = { id: "67", text: "67 (temporary)" };
// A fonte do jogo desenha um coração e uma caveira no lugar do texto destes dois.
const SIGN_DRAWINGS: Record<number, string> = { 11: "♡", 12: "☠" };
/** Ação do usuário. Sinais e Dançar abrem uma seção para filtrar qual deles. */
export const USER_ACTION: WiredSection[] = [
	{
		id: "action",
		kind: "select",
		title: "wiredfurni.params.action_selection",
		options: [...numbered("action", [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11]), ACTION_67],
	},
	{
		kind: "checks",
		title: "wiredfurni.params.sign_selection",
		shownWhen: { action: ["10"] },
		options: [
			{
				key: "wiredfurni.params.sign_filter",
				field: {
					kind: "select",
					placeholder: "wiredfurni.tooltip.sign",
					options: numbered("action.sign", Array.from({ length: 18 }, (_, id) => id)).map((option) => {
						const text = SIGN_DRAWINGS[Number(option.id)];
						return text ? { id: option.id, text } : option;
					}),
				},
			},
		],
	},
	{
		kind: "checks",
		title: "wiredfurni.params.dance_selection",
		shownWhen: { action: ["11"] },
		options: [
			{
				key: "wiredfurni.params.dance_filter",
				field: {
					kind: "select",
					placeholder: "wiredfurni.tooltip.dance",
					options: numbered("action.dance", [1, 2, 3, 4]),
				},
			},
		],
	},
];

/** Efeitos de usuário, na ordem do jogo. O que não tem nome aparece pelo código dele. */
const USER_EFFECTS = [1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 53, 64, 65, 89, 92, 162, 186, 196, 235, 3, 17, 18];
const EFFECT_FURNI = "furni";
/** Lista de efeitos e a fonte de mobis que só vale com "Usar os mobis de efeito selecionados". */
export const USER_EFFECT_LIST: WiredSection = {
	id: "effect",
	kind: "select",
	title: "wiredfurni.params.user_effect.selection",
	options: [
		{ id: "0", key: "wiredfurni.params.user_effect.none" },
		{ id: EFFECT_FURNI, key: "wiredfurni.params.user_effect.from_fx_furniture" },
		...USER_EFFECTS.map((id) => (id === 235 ? { id: String(id), text: `fx_${id}` } : { id: String(id), key: `fx_${id}` })),
	],
};
export const USER_EFFECT_FURNI: WiredSection = {
	...PICKED_FURNI,
	title: "wiredfurni.params.user_effect.fx_furniture",
	disabledWhen: { effect: [0, ...USER_EFFECTS] },
};
