// Janelas das Condições.

import {
	ANY_TEAM,
	CHESTS,
	DIRECTIONS,
	FURNI_SOURCES,
	GROUP,
	HAND_ITEM,
	numbered,
	PICKED_FURNI,
	REFERENCE_SOURCES,
	SINGLE_PICK_SOURCES,
	teamsAnd,
	TIME_ZONE,
	USER_ACTION,
	USER_EFFECT_FURNI,
	USER_EFFECT_LIST,
	USER_SOURCES,
	USER_TYPE,
	USERS,
	VALUE_COMPARISON,
	VARIABLE_SOURCES,
} from "./parts";
import type {
	NumberField,
	ReferenceSection,
	SectionOf,
	SourceSection,
	WiredSection,
	WiredWindowDefinition,
} from "./types";

/** "Condição de correspondência se:", com o texto do que a Condição compara. */
const quantifier = (of: "furni" | "users" | "variables", negative = false): WiredSection => ({
	kind: "choice",
	title: "wiredfurni.params.quantifier_selection",
	options: [0, 1].map((id) => `wiredfurni.params.quantifier.${of}.${negative ? "neg." : ""}${id}`),
	shaded: true,
});
/** A parte final das Condições que comparam mobis. */
const furniMatch = (negative = false): WiredSection[] => [
	{ kind: "picks" },
	{ kind: "advanced", sections: [quantifier("furni", negative), PICKED_FURNI] },
];
/** A parte final das Condições que comparam usuários. */
const userMatch = (negative = false): WiredSection => ({
	kind: "advanced",
	sections: [quantifier("users", negative), USERS],
});

/** Uma Condição e a versão negativa dela, que muda o título e alguns textos. */
const withNegative = (
	positive: string,
	negative: string,
	sections: (negative: boolean) => WiredSection[],
	{ kind = "CONDIÇÃO WIRED", link }: Partial<WiredWindowDefinition> = {},
): Record<string, WiredWindowDefinition> => ({
	[positive]: { kind, link, sections: sections(false) },
	[negative]: { kind: "WIRED CONDIÇÃO NEGATIVA", link, sections: sections(true) },
});
/** "Permite ativação se:", para um ou para todos os mobis. A negativa tem os próprios textos. */
const requirement = (ids: [number, number], initial: number) => (negative: boolean): WiredSection[] => [
	{
		kind: "choice",
		title: "wiredfurni.params.requireall",
		options: ids.map((id) => `wiredfurni.params.${negative ? "not_" : ""}requireall.${id}`),
		initial,
	},
	{ kind: "picks" },
	{ kind: "advanced", sections: [PICKED_FURNI] },
];

/** Fonte de mobis das janelas com duas listas de escolhidos. */
const furniSource = (title: string): SourceSection => ({
	kind: "source",
	title,
	sources: FURNI_SOURCES,
	initial: "furni.100",
});
const ANY_VARIABLE: SectionOf<"variable"> = {
	kind: "variable",
	title: "wiredfurni.params.variables.variable_selection",
	targets: ["furni", "user", "global", "context"],
	initial: "user",
};
const VARIABLE_SOURCE: SourceSection = {
	kind: "source",
	title: "wiredfurni.params.sources.merged.title.variables",
	sources: VARIABLE_SOURCES,
};
/** Quantidade de itens do baú, que também pode vir de uma variável. */
const CHEST_AMOUNT: Omit<ReferenceSection, "sources"> = {
	kind: "reference",
	title: "wiredfurni.params.chest_compare_amount",
	target: "context",
	min: 0,
	max: 1000000,
};

const COMPARISON: WiredSection = {
	kind: "choice",
	title: "wiredfurni.params.comparison_selection",
	options: [0, 1, 2].map((id) => `wiredfurni.params.comparison.${id}`),
};
const TRIGGERER_TEAM = teamsAnd("wiredfurni.params.team.triggerer");

/** Filtro de data ou hora: sem filtro, um valor exato ou um período. */
const timeRange = (name: string, min: number, max: number, width: number): WiredSection => {
	const field: NumberField = { min, max, initial: min };
	return {
		kind: "choice",
		title: `wiredfurni.params.time.${name}_selection`,
		options: [
			"wiredfurni.params.time.skip",
			{ key: "wiredfurni.params.time.exact", field: { kind: "numbers", fields: [field], width }, beside: true },
			{ key: "wiredfurni.params.time.range", field: { kind: "numbers", fields: [field, field], width }, beside: true },
		],
	};
};
/** Dias da semana ou meses, todos marcados no começo. */
const timeChecks = (name: "weekday" | "month", total: number, columns: 2 | 3): WiredSection => {
	const options = Array.from({ length: total }, (_, index) => `wiredfurni.params.time.${name}.${index + 1}`);
	return { kind: "checks", title: `wiredfurni.params.time.${name}_selection`, options, checked: options, columns };
};
const dateField = (title: string): WiredSection => ({
	kind: "text",
	title,
	value: "1969/12/31 21:00",
	maxLength: 1000,
});

export const CONDITIONS: Record<string, WiredWindowDefinition> = {
	wf_cnd_time_less_than: {
		kind: "CONDIÇÃO WIRED",
		sections: [
			{ kind: "amount", title: "wiredfurni.params.allowbefore2", min: 0.5, max: 600, initial: 9.5, step: 0.5 },
		],
	},

	wf_cnd_time_more_than: {
		kind: "CONDIÇÃO WIRED",
		sections: [
			{ kind: "amount", title: "wiredfurni.params.allowafter2", min: 0.5, max: 600, initial: 9.5, step: 0.5 },
		],
	},

	wf_cnd_date_rng_active: {
		kind: "CONDIÇÃO WIRED",
		sections: [dateField("wiredfurni.params.startdate"), dateField("wiredfurni.params.enddate")],
	},

	wf_cnd_match_date: {
		kind: "CONDIÇÃO WIRED",
		sections: [
			timeChecks("weekday", 7, 2),
			timeRange("day", 1, 31, 34),
			timeChecks("month", 12, 3),
			timeRange("year", 0, 9999, 44),
			TIME_ZONE,
		],
	},

	wf_cnd_match_time: {
		kind: "CONDIÇÃO WIRED",
		sections: [timeRange("hour", 0, 23, 34), timeRange("minute", 0, 59, 34), timeRange("second", 0, 59, 34), TIME_ZONE],
	},

	wf_cnd_counter_time_matches: {
		kind: "CONDIÇÃO WIRED",
		sections: [
			COMPARISON,
			{ kind: "slider", value: "wiredfurni.params.clock_minutes_elapsed", max: 99 },
			{ kind: "slider", value: "wiredfurni.params.clock_seconds_elapsed", max: 59.5, step: 0.5 },
			...furniMatch(),
		],
	},

	wf_cnd_team_has_rank: {
		kind: "CONDIÇÃO WIRED",
		sections: [
			TRIGGERER_TEAM,
			{
				kind: "choice",
				title: "wiredfurni.params.placement_selection",
				options: [1, 2, 3, 4].map((id) => ({ key: `wiredfurni.params.placement.${id}` })),
				columns: 4,
			},
			userMatch(),
		],
	},

	wf_cnd_team_has_score: {
		kind: "CONDIÇÃO WIRED",
		sections: [
			TRIGGERER_TEAM,
			COMPARISON,
			{ kind: "amount", title: "wiredfurni.params.setscore2", min: 0, max: 1000, initial: 0 },
			userMatch(),
		],
	},

	wf_cnd_actor_dir: {
		kind: "CONDIÇÃO WIRED",
		sections: [
			{
				kind: "checks",
				title: "wiredfurni.params.direction_selection",
				options: DIRECTIONS,
				columns: 4,
			},
			userMatch(),
		],
	},

	wf_cnd_has_altitude: {
		kind: "CONDIÇÃO WIRED",
		sections: [
			COMPARISON,
			{ kind: "amount", title: "wiredfurni.params.setaltitude", min: 0, max: 80, initial: 0, step: 0.01 },
			...furniMatch(),
		],
	},

	...withNegative("wf_cnd_actor_in_group", "wf_cnd_not_in_group", (negative) => [GROUP, userMatch(negative)]),
	...withNegative("wf_cnd_actor_in_team", "wf_cnd_not_in_team", (negative) => [ANY_TEAM, userMatch(negative)]),
	...withNegative("wf_cnd_has_handitem", "wf_cnd_not_has_handitem", (negative) => [HAND_ITEM, userMatch(negative)]),
	...withNegative("wf_cnd_user_performs_action", "wf_cnd_not_user_performs_action", (negative) => [
		...USER_ACTION,
		userMatch(negative),
	]),
	...withNegative("wf_cnd_has_furni_on", "wf_cnd_not_furni_on", requirement([0, 1], 0)),
	...withNegative("wf_cnd_furnis_hv_avtrs", "wf_cnd_not_hv_avtrs", requirement([2, 3], 1)),
	...withNegative("wf_cnd_trggrer_on_frn", "wf_cnd_not_trggrer_on", (negative) => [
		{ kind: "picks" },
		{ kind: "advanced", sections: [quantifier("users", negative), PICKED_FURNI, USERS] },
	]),
	...withNegative(
		"wf_cnd_match_snapshot",
		"wf_cnd_not_match_snap",
		(negative) => [
			{
				kind: "checks",
				title: "wiredfurni.params.conditions",
				options: ["state", "direction", "position", "altitude"].map((key) => `wiredfurni.params.condition.${key}`),
			},
			...furniMatch(negative),
		],
		{ link: "wiredfurni.applysnapshot" },
	),
	...withNegative("wf_cnd_triggerer_match", "wf_cnd_not_triggerer_match", (negative) => [
		USER_TYPE,
		{
			kind: "choice",
			title: "wiredfurni.params.picktriggerer",
			options: [
				"wiredfurni.params.anyavatar",
				{
					key: "wiredfurni.params.certainavatar",
					field: { kind: "text", maxLength: 32, tooltip: "wiredfurni.tooltip.avatarname" },
				},
			],
		},
		{
			kind: "advanced",
			sections: [
				quantifier("users", negative),
				{ ...USERS, title: "wiredfurni.params.sources.users.title.match.0" },
				{
					kind: "source",
					title: "wiredfurni.params.sources.users.title.match.1",
					sources: ["users.0", "users.101", "users.200", "users.201"],
					initial: "users.101",
				},
			],
		},
	]),

	wf_cnd_valid_moves: { kind: "CONDIÇÃO WIRED", sections: [] },

	wf_cnd_slc_quantity: {
		kind: "CONDIÇÃO WIRED",
		sections: [
			COMPARISON,
			{ kind: "amount", title: "wiredfurni.params.setamount2", min: 0, max: 100, initial: 5 },
			{
				kind: "source",
				title: "wiredfurni.params.sources.merged.title",
				sources: { furni: ["furni.0", "furni.200", "furni.201"], user: USER_SOURCES },
				initial: { furni: "furni.200", user: "users.200" },
				target: "furni",
			},
		],
	},

	...withNegative("wf_cnd_user_count_in", "wf_cnd_not_user_count", () => [
		{ kind: "slider", value: "wiredfurni.params.usercountmin", max: 125, initial: 1 },
		{ kind: "slider", value: "wiredfurni.params.usercountmax", max: 125, initial: 50 },
	]),
	...withNegative("wf_cnd_stuff_is", "wf_cnd_not_stuff_is", (negative) => [
		{ kind: "picks" },
		quantifier("furni", negative),
		{ ...furniSource("wiredfurni.params.sources.furni.title.match.0"), initial: "furni.0" },
		furniSource("wiredfurni.params.sources.furni.title.match.1"),
	]),
	...withNegative(
		"wf_cnd_ui_is_open",
		"wf_cnd_ui_not_open",
		(negative) => [
			{
				kind: "checks",
				title: "wired.ui.window_id",
				options: ["wiredfurni.params.ui_is_open.option"],
				folded: true,
			},
			quantifier("furni", negative),
			{ ...PICKED_FURNI, title: "wiredfurni.params.sources.furni.title.wired_ui" },
			USERS,
		],
		{ kind: "WIRED CONDIÇÃO" },
	),

	wf_cnd_chest_has_items: {
		kind: "WIRED CONDIÇÃO",
		sections: [
			VALUE_COMPARISON,
			{
				...CHEST_AMOUNT,
				sources: { ...VARIABLE_SOURCES, furni: SINGLE_PICK_SOURCES },
				initial: { furni: "furni.200", user: "users.200" },
			},
			quantifier("furni"),
			{ ...CHESTS, sources: SINGLE_PICK_SOURCES },
		],
	},

	wf_cnd_chest_has_item_type: {
		kind: "WIRED CONDIÇÃO",
		sections: [
			VALUE_COMPARISON,
			{ ...CHEST_AMOUNT, sources: VARIABLE_SOURCES },
			quantifier("furni"),
			furniSource("wiredfurni.params.sources.furni.title.item_types"),
			{ ...CHESTS, initial: "furni.101" },
		],
	},

	...withNegative("wf_cnd_has_var", "wf_cnd_neg_has_var", (negative) => [
		{
			kind: "variable",
			title: "wiredfurni.params.variables.variable_selection",
			targets: ["furni", "user", "context"],
			initial: "user",
			requires: "optional",
		},
		quantifier("variables", negative),
		{
			kind: "source",
			title: "wiredfurni.params.sources.merged.title.variables",
			sources: { furni: SINGLE_PICK_SOURCES, user: USER_SOURCES, context: ["context"] },
			initial: { furni: "furni.100" },
		},
	]),

	wf_cnd_var_val_match: {
		kind: "CONDIÇÃO WIRED",
		sections: [
			{ ...ANY_VARIABLE, requires: "value" },
			VALUE_COMPARISON,
			{
				kind: "reference",
				title: "wiredfurni.params.variables.reference_value",
				...REFERENCE_SOURCES,
				target: "global",
				sameHolder: true,
			},
			quantifier("variables"),
			VARIABLE_SOURCE,
		],
	},

	wf_cnd_var_age_match: {
		kind: "CONDIÇÃO WIRED",
		width: 334,
		sections: [
			// Só as variáveis criadas pelo usuário guardam as duas datas.
			{ ...ANY_VARIABLE, requires: "created" },
			{
				kind: "choice",
				title: "wiredfurni.params.variables.compare_value",
				options: [0, 1].map((id) => `wiredfurni.params.variables.compare_value.${id}`),
				columns: 2,
			},
			{
				kind: "choice",
				title: "wiredfurni.params.comparison_selection",
				options: [0, 2].map((id) => `wiredfurni.params.comparison.${id}`),
				columns: 2,
			},
			{
				kind: "reference",
				title: "wiredfurni.params.variables.time_selection",
				...REFERENCE_SOURCES,
				target: "global",
				unit: { options: numbered("variables.duration", [0, 1, 2, 3, 4, 5, 6, 7]), initial: 1 },
			},
			quantifier("variables"),
			VARIABLE_SOURCE,
		],
	},

	...withNegative(
		"wf_cnd_cine_camera_controlled",
		"wf_cnd_cine_no_camera_control",
		(negative) => [quantifier("users", negative), USERS],
		{ kind: "WIRED CONDIÇÃO" },
	),

	...withNegative(
		"wf_cnd_user_has_effect",
		"wf_cnd_not_user_has_effect",
		(negative) => [
			USER_EFFECT_LIST,
			{ kind: "advanced", sections: [quantifier("users", negative), USER_EFFECT_FURNI, USERS] },
		],
		{ kind: "WIRED CONDIÇÃO" },
	),
};
