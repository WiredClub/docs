// Janelas dos Seletores.

import {
	ANY_TEAM,
	GROUP,
	HAND_ITEM,
	numbered,
	PICKED_FURNI,
	USER_ACTION,
	USER_TYPE,
	VALUE_COMPARISON,
	VARIABLE_SOURCES,
} from "./parts";
import type {
	ReferenceSection,
	SectionOf,
	VariableTarget,
	When,
	WiredSection,
	WiredWindowDefinition,
} from "./types";

/** "Opções do seletor", igual em todos eles. */
const SELECTOR_OPTIONS: WiredSection = {
	kind: "checks",
	title: "wiredfurni.params.selector_options_selector",
	options: ["wiredfurni.params.selector_option.0", "wiredfurni.params.selector_option.1"],
};
/** Seletor com as próprias seções, as opções em comum e o que o jogo mostra depois delas. */
const selector = (sections: WiredSection[] = [], after: WiredSection[] = []): WiredWindowDefinition => ({
	kind: "SELETOR WIRED",
	sections: [...sections, SELECTOR_OPTIONS, ...after],
});

/** Um Seletor não pode usar o que outro Seletor escolheu, então essa fonte não aparece. */
const SELECTOR_SOURCES = { furni: ["furni.0", "furni.100", "furni.201"], user: ["users.0", "users.201"] };
const SELECTOR_PICKS: WiredSection[] = [
	{ kind: "picks" },
	{ kind: "advanced", sections: [{ ...PICKED_FURNI, sources: SELECTOR_SOURCES.furni }] },
];
/** Fontes do painel que escolhe uma variável, com as mesmas regras. */
const REFERENCE: Pick<ReferenceSection, "sources" | "initial"> = {
	sources: { ...VARIABLE_SOURCES, ...SELECTOR_SOURCES },
	initial: { furni: "furni.100" },
};

const NEIGHBORHOOD = selector(
	[{ kind: "floor" }],
	[
		{
			kind: "source",
			title: "wiredfurni.params.sources.merged.title.neighborhood",
			sources: SELECTOR_SOURCES,
			initial: { furni: "furni.100" },
			target: "user",
		},
	],
);

const variableOf = (target: VariableTarget): SectionOf<"variable"> => ({
	id: "variable",
	kind: "variable",
	title: "wiredfurni.params.variables.variable_selection",
	targets: [target],
	initial: target,
});
/** A comparação só vale com uma variável que tem valor e a caixa marcada. */
const WITHOUT_VALUE: When = { variable: ["", "flag"] };
const withVariable = (target: VariableTarget): WiredWindowDefinition =>
	selector([
		variableOf(target),
		{
			id: "byValue",
			kind: "checks",
			title: "wiredfurni.params.choose_type",
			options: ["wiredfurni.params.variables.value_settings.select_by_value"],
			disabledWhen: WITHOUT_VALUE,
		},
		{ ...VALUE_COMPARISON, disabledWhen: [WITHOUT_VALUE, { byValue: ["off"] }] },
		{
			kind: "reference",
			title: "wiredfurni.params.variables.reference_value",
			...REFERENCE,
			target: "global",
			sameHolder: true,
			disabledWhen: [WITHOUT_VALUE, { byValue: ["off"] }],
		},
	]);

const FILTER_AMOUNT: WiredSection = {
	kind: "reference",
	title: "wiredfurni.params.setfilter",
	...REFERENCE,
	target: "user",
	value: 10,
	min: 1,
	max: 1000,
};
const filterByVariable = (target: VariableTarget): WiredWindowDefinition => ({
	kind: "FILTRO WIRED",
	sections: [
		{ ...variableOf(target), requires: "value" },
		{
			kind: "select",
			title: "wiredfurni.params.variables.sort_by",
			options: numbered("variables.sort_by", [0, 1, 2, 3, 4, 5]).map((option) =>
				// Só as variáveis criadas pelo usuário guardam as datas de criação e de modificação.
				Number(option.id) < 2 ? option : { ...option, shownWhen: { "variable.created": ["", "on"] } },
			),
		},
		FILTER_AMOUNT,
	],
});

export const SELECTORS: Record<string, WiredWindowDefinition> = {
	wf_slc_furni_signal: selector(),
	wf_slc_users_signal: selector(),
	wf_slc_furni_picks: selector([], [{ kind: "picks" }]),
	wf_slc_users_bytype: selector([USER_TYPE]),
	wf_slc_users_team: selector([ANY_TEAM]),
	wf_slc_users_group: selector([GROUP]),

	wf_slc_users_byaction: selector(USER_ACTION),
	wf_slc_users_handitem: selector([HAND_ITEM]),
	wf_slc_users_byname: selector([
		{ kind: "text", title: "wiredfurni.params.enter_names", maxLength: 1000, multiline: { height: 139 } },
	]),
	wf_slc_furni_area: selector([{ kind: "area" }]),
	wf_slc_users_area: selector([{ kind: "area" }]),
	wf_slc_furni_altitude: selector([
		{
			kind: "choice",
			title: "wiredfurni.params.comparison_selection",
			options: [0, 1, 2].map((id) => `wiredfurni.params.comparison.${id}`),
		},
		{ kind: "amount", title: "wiredfurni.params.setaltitude", min: 0, max: 80, initial: 0, step: 0.01 },
	]),
	wf_slc_furni_bytype: selector(
		[{ kind: "checks", title: "wiredfurni.params.select_options", options: ["wiredfurni.params.state_match"] }],
		SELECTOR_PICKS,
	),
	wf_slc_furni_onfurni: selector(
		[
			{
				kind: "choice",
				title: "wiredfurni.params.selection_type",
				options: [0, 1, 2, 3].map((id) => `wiredfurni.params.onfurni.${id}`),
			},
		],
		SELECTOR_PICKS,
	),
	wf_slc_users_onfurni: selector([], SELECTOR_PICKS),
	wf_slc_remote: selector(
		[
			{
				kind: "choice",
				title: "wiredfurni.params.remote_selection.type",
				options: [0, 1].map((id) => `wiredfurni.params.remote_selection.type.${id}`),
			},
			{
				kind: "choice",
				title: "wiredfurni.params.remote_selection.filter",
				options: [
					"wiredfurni.params.remote_selection.filter.0",
					{
						key: "wiredfurni.params.remote_selection.filter.1",
						field: { kind: "numbers", fields: [{ min: 0, max: 2147483647, initial: 0 }], width: 48 },
						beside: true,
					},
				],
			},
		],
		SELECTOR_PICKS,
	),
	wf_slc_furni_neighborhood: NEIGHBORHOOD,
	wf_slc_users_neighborhood: NEIGHBORHOOD,
	wf_slc_furni_with_var: withVariable("furni"),
	wf_slc_users_with_var: withVariable("user"),

	wf_xtra_filter_furni: { kind: "WIRED FILTRO", sections: [FILTER_AMOUNT] },
	wf_xtra_filter_users: { kind: "WIRED FILTRO", sections: [FILTER_AMOUNT] },
	wf_xtra_filter_furni_by_var: filterByVariable("furni"),
	wf_xtra_filter_users_by_var: filterByVariable("user"),
};
