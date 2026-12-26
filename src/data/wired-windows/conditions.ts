// Janelas das Condições.

import {
	ANY_TEAM,
	DIRECTIONS,
	GROUP,
	HAND_ITEM,
	PICKED_FURNI,
	teamsAnd,
	TIME_ZONE,
	USER_ACTION,
	USER_TYPE,
	USERS,
} from "./parts";
import type { NumberField, WiredSection, WiredWindowDefinition } from "./types";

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
	link?: string,
): Record<string, WiredWindowDefinition> => ({
	[positive]: { kind: "CONDIÇÃO WIRED", link, sections: sections(false) },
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
		"wiredfurni.applysnapshot",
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
};
