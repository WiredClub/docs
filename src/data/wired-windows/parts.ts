// Partes que se repetem em janelas de mais de uma categoria.

import type { ChoiceOption, SectionOf, SourceKey, SourceSection, WiredOption, WiredSection } from "./types";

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

export const TEAMS: SectionOf<"choice"> = {
	kind: "choice",
	title: "wiredfurni.params.team",
	options: [1, 2, 3, 4].map((id) => `wiredfurni.params.team.${id}`),
	columns: 2,
};
/** Opções numeradas de uma lista, como `wiredfurni.params.click_settings.user.0`. */
export const numbered = (key: string, ids: number[]): WiredOption[] =>
	ids.map((id) => ({ id: String(id), key: `wiredfurni.params.${key}.${id}` }));

/** As oito direções, na ordem do jogo. */
export const DIRECTIONS: ChoiceOption[] = [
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
