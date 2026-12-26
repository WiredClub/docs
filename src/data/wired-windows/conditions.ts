// Janelas das Condições.

import { PICKED_FURNI, teamsAnd, TIME_ZONE, USERS } from "./parts";
import type { NumberField, WiredSection, WiredWindowDefinition } from "./types";

/** "Condição de correspondência se:", com o texto do que a Condição compara. */
const quantifier = (of: "furni" | "users" | "variables"): WiredSection => ({
	kind: "choice",
	title: "wiredfurni.params.quantifier_selection",
	options: [0, 1].map((id) => `wiredfurni.params.quantifier.${of}.${id}`),
	shaded: true,
});
/** A parte final das Condições que comparam mobis. */
const FURNI_MATCH: WiredSection[] = [
	{ kind: "picks" },
	{ kind: "advanced", sections: [quantifier("furni"), PICKED_FURNI] },
];
/** A parte final das Condições que comparam usuários. */
const USER_MATCH: WiredSection = { kind: "advanced", sections: [quantifier("users"), USERS] };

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
			...FURNI_MATCH,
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
			USER_MATCH,
		],
	},

	wf_cnd_team_has_score: {
		kind: "CONDIÇÃO WIRED",
		sections: [
			TRIGGERER_TEAM,
			COMPARISON,
			{ kind: "amount", title: "wiredfurni.params.setscore2", min: 0, max: 1000, initial: 0 },
			USER_MATCH,
		],
	},
};
