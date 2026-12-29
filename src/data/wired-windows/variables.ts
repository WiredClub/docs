// Janelas das Variáveis e dos Extras de Variável.

import { COLUMN_TYPES, nextColumn } from "../wiredColumns";
import type { CheckOption, WiredOption, WiredSection, WiredWindowDefinition } from "./types";

const NAME: WiredSection = { kind: "name", title: "wiredfurni.params.variables.variable_name" };
const HAS_VALUE: WiredSection = {
	kind: "checks",
	title: "wiredfurni.params.variables.settings",
	options: ["wiredfurni.params.variables.settings.has_value"],
};
/** Por quanto tempo a variável existe. A primeira opção vem marcada. */
const availability = (...ids: number[]): WiredSection => ({
	kind: "choice",
	title: "wiredfurni.params.variables.availability",
	options: ids.map((id) => `wiredfurni.params.variables.availability.${id}`),
});

/** Quarto e variáveis de exemplo da lista de De outro quarto. */
const example = (room: string, variables: string[]): WiredOption[] =>
	variables.map((name) => ({ id: name, text: name, shownWhen: { room: [room] } }));

/** O que Importar e Compartilhar levam de um quarto para outro. */
const SHARED: WiredSection = {
	kind: "checks",
	title: "wiredfurni.params.variables.addon_sharing.categories",
	options: ["text_connectors", "subvariable_creators", "variable_fx"].map(sharing),
	checked: ["text_connectors", "subvariable_creators", "variable_fx"].map(sharing),
};
function sharing(category: string) {
	return `wiredfurni.params.variables.addon_sharing.${category}`;
}

/** Subvariáveis que a janela cria, na ordem do jogo. O nome de cada uma não muda. */
const subvariables = (key: string, names: Record<number, string>): CheckOption[] =>
	Object.entries(names).map(([id, name]) => ({
		key: `wiredfurni.params.${key}.subvariable.${id}`,
		field: { kind: "copy", text: name },
		beside: true,
	}));

const levelUp = (key: string) => `wiredfurni.params.levelup.${key}`;
const levelNumber = (key: string, initial: number) => ({ key: levelUp(key), min: 1, max: 100000, initial, width: 43 });
const MAX_LEVEL = { key: levelUp("max_level"), min: 2, max: 100000, initial: 50, width: 28 };

const board = (key: string) => `wiredfurni.params.variable_leaderboard.${key}`;
const plain = (values: number[]): WiredOption[] => values.map((value) => ({ id: String(value), text: String(value) }));
/** As quatro colunas do Placar. A primeira é sempre o nome de usuário. */
const COLUMNS = Array.from({ length: 4 }).reduce<string[]>((types) => [...types, types.length ? nextColumn(types) : "username"], []);
const columnType = (type: string) => {
	const types = Object.keys(COLUMN_TYPES).filter((id) => (type === "username" ? id === type : id !== "username"));
	return { options: types.map((id) => ({ id, key: board(`column.${id}`) })), initial: types.indexOf(type) };
};
const WITHOUT_FILTER = { filter: ["off"] };

export const VARIABLES: Record<string, WiredWindowDefinition> = {
	wf_var_furni: { kind: "WIRED VARIÁVEL", sections: [NAME, HAS_VALUE, availability(1, 10)] },
	wf_var_user: { kind: "WIRED VARIÁVEL", sections: [NAME, HAS_VALUE, availability(0, 10, 11)] },
	wf_var_room: {
		kind: "WIRED VARIÁVEL",
		sections: [
			NAME,
			{
				kind: "display",
				title: "wiredfurni.params.variables.inspection",
				text: "wiredfurni.params.variables.inspection.current_value",
				params: { value: 0 },
			},
			availability(1, 10, 11),
		],
	},
	wf_var_context: { kind: "WIRED VARIÁVEL", sections: [NAME, HAS_VALUE] },

	wf_var_reference: {
		kind: "WIRED VARIÁVEL",
		sections: [
			{ kind: "name", title: "wiredfurni.params.variables.variable_name", follows: "reference" },
			{
				id: "room",
				kind: "select",
				title: "wiredfurni.params.variables.room_selection",
				placeholder: "wiredfurni.params.variables.room_selection.tooltip",
				options: ["Docs Wired Club", "Wired Club"].map((text) => ({ id: text, text })),
			},
			{
				id: "reference",
				kind: "select",
				title: "wiredfurni.params.variables.variable_ref_selection",
				placeholder: "wiredfurni.params.variables.variable_selection.tooltip",
				options: [
					...example("Docs Wired Club", ["github_id", "linked_gh", "opened_prs"]),
					...example("Wired Club", ["checkpoint", "pontuacao_coletiva"]),
				],
			},
			{
				kind: "checks",
				title: "wiredfurni.params.variables.settings",
				options: ["wiredfurni.params.variables.settings.read_only"],
				checked: ["wiredfurni.params.variables.settings.read_only"],
			},
		],
	},

	wf_var_echo: {
		kind: "VARIÁVEL WIRED",
		sections: [
			NAME,
			{
				kind: "variable",
				title: "wiredfurni.params.variables.variable_selection",
				targets: ["furni", "user", "global", "context"],
				initial: "user",
			},
		],
	},

	wf_var_pointer: {
		kind: "WIRED VARIÁVEL",
		targets: { options: ["furni", "user", "global", "context"], initial: "user" },
		sections: [
			{ kind: "info", text: "wiredfurni.params.variables.pointer.usage_info" },
			NAME,
			{
				kind: "variable",
				title: "wiredfurni.params.variables.pointer.accessor",
				targets: ["context"],
				initial: "context",
				requires: "created",
				own: true,
			},
		],
	},

	wf_xtra_var_import: {
		kind: "EXTRA VARIÁVEL",
		sections: [{ kind: "info", text: "wiredfurni.params.variables.addon_import.usage_info" }, SHARED],
	},
	wf_xtra_var_share: {
		kind: "EXTRA VARIÁVEL",
		sections: [
			{ kind: "info", text: "wiredfurni.params.variables.addon_share.usage_info" },
			{ ...SHARED, action: "wiredfurni.params.variables.addon_share.synchronize" },
		],
	},

	wf_xtra_var_text_connector: {
		kind: "VARIÁVEL EXTRA",
		sections: [
			{
				kind: "text",
				title: "wiredfurni.params.variables.connect_text.title",
				placeholder: "wiredfurni.params.variables.connect_text.caption",
				maxLength: 1000,
				multiline: { height: 100 },
			},
		],
	},

	wf_xtra_var_time_util: {
		kind: "EXTRA VARIÁVEL",
		sections: [
			{
				kind: "select",
				title: "wiredfurni.params.choose_type",
				options: [0, 1, 2].map((id) => ({ id: String(id), key: `wiredfurni.params.time_util.mode.${id}` })),
				initial: 1,
			},
			{
				kind: "checks",
				title: "wiredfurni.params.create_subvariables",
				folded: false,
				options: subvariables("time_util", {
					1: "milliseconds_of_seconds",
					2: "seconds_of_minute",
					3: "minute_of_hour",
					4: "hour_of_day",
					5: "day_of_week",
					6: "day_of_month",
					7: "day_of_year",
					8: "week_of_year",
					9: "month_of_year",
					10: "year",
				}),
			},
			{
				kind: "checks",
				title: "wiredfurni.params.create_subvariables.advanced",
				folded: true,
				hint: "wiredfurni.params.time_util.advanced_info",
				options: subvariables("time_util", {
					20: "millisecond",
					21: "second",
					22: "minute",
					23: "hour",
					24: "day",
					25: "week",
					26: "month",
				}),
			},
		],
	},

	wf_xtra_var_lvlup_system: {
		kind: "EXTRA VARIÁVEL",
		sections: [
			{
				id: "mode",
				kind: "choice",
				title: levelUp("mode"),
				folded: false,
				options: [
					{
						key: levelUp("mode.1"),
						field: { kind: "numbers", fields: [levelNumber("step_size", 100), MAX_LEVEL], stacked: true },
					},
					{
						key: levelUp("mode.2"),
						field: {
							kind: "numbers",
							fields: [levelNumber("first_level_xp", 100), levelNumber("increase_factor", 20), MAX_LEVEL],
							stacked: true,
						},
					},
					{
						key: levelUp("mode.0"),
						field: {
							kind: "area",
							placeholder: levelUp("interpolation_placeholder"),
							maxLength: 1000,
							height: 60,
							allowed: "0-9=\n",
						},
					},
				],
			},
			{ kind: "levels", title: levelUp("preview"), mode: "mode", levels: [1, 2, 3, 5, 10, 20], folded: true },
			{
				kind: "checks",
				title: "wiredfurni.params.create_subvariables",
				folded: false,
				options: subvariables("levelup", {
					0: "current_level",
					1: "current_xp",
					2: "progress",
					3: "progress_percentage",
					4: "xp_required",
					5: "xp_remaining",
					6: "is_maxed",
					7: "max_level",
				}),
			},
		],
	},

	wf_xtra_var_leaderboard: {
		kind: "EXTRA VARIÁVEL",
		width: 322,
		sections: [
			{
				kind: "form",
				title: board("section.general"),
				fields: [
					{ key: board("title"), maxLength: 50, error: "wiredfurni.error.variable_leaderboard.title_required" },
					{ key: board("description"), maxLength: 80 },
				],
				lists: [
					{
						title: board("section.sorting"),
						options: ["highest_value", "lowest_value", "oldest_creation", "latest_creation", "oldest_update", "latest_update"].map(
							(id) => ({ id, key: board(`sort.${id}`) }),
						),
					},
					{ title: board("entries_per_page"), options: plain([10, 15, 20]) },
				],
			},
			{
				kind: "columns",
				title: board("section.columns"),
				count: { title: board("columns.count"), options: plain([1, 2, 3, 4]), initial: 1 },
				columns: COLUMNS.map((type) => ({
					type: columnType(type),
					name: COLUMN_TYPES[type].name,
					width: {
						options: ["small", "medium", "large", "xl"].map((id) => ({ id, key: board(`column_width.${id}`) })),
						initial: COLUMN_TYPES[type].width,
					},
				})),
			},
			{
				kind: "labels",
				title: board("section.multi_variable"),
				text: board("multi_variable_info"),
				action: board("suggest"),
				variables: ["pontuacao"],
				folded: true,
			},
			{
				id: "filter",
				kind: "group",
				title: board("section.filter"),
				check: board("filter.enabled"),
				plain: true,
				folded: true,
				sections: [
					{
						id: "filtering",
						kind: "variable",
						title: board("filter.variable"),
						targets: ["user"],
						initial: "user",
						requires: "created",
						error: "wiredfurni.error.variable_leaderboard.filter_required",
						disabledWhen: WITHOUT_FILTER,
					},
					{
						id: "compare",
						kind: "checks",
						options: [board("filter.compare")],
						disabledWhen: [WITHOUT_FILTER, { filtering: ["", "flag"] }],
					},
					{
						kind: "reference",
						title: board("filter.operand"),
						untitled: true,
						sources: ["global"],
						target: "global",
						onlyTarget: true,
						disabledWhen: [WITHOUT_FILTER, { filtering: ["", "flag"] }, { compare: ["off"] }],
					},
				],
			},
			{
				kind: "place",
				title: board("section.location"),
				text: board("location.drag_status"),
				fields: [
					{ key: board("location.tile"), min: -2147483648, max: 2147483647, initial: 0, width: 40 },
					{ min: -2147483648, max: 2147483647, initial: 0, width: 40 },
					{ key: board("location.offset"), min: -32, max: 32, initial: 0, width: 40 },
					{ min: -2147483648, max: 2147483647, initial: 0, width: 40 },
				],
			},
		],
	},
};
