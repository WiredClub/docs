// Janelas dos Extras.

import {
	CHESTS,
	FURNI_SOURCES,
	PICKED_FURNI,
	REFERENCE_SOURCES,
	SINGLE_PICK_SOURCES,
	USER_SOURCES,
	USERS,
	VARIABLE_SOURCES,
} from "./parts";
import type {
	CheckOption,
	ReferenceSection,
	SectionOf,
	SourceSection,
	VariableTarget,
	When,
	WiredSection,
	WiredWindowDefinition,
} from "./types";

const extra = (...sections: WiredSection[]): WiredWindowDefinition => ({ kind: "WIRED EXTRA", sections });
const textExtra = (...sections: WiredSection[]): WiredWindowDefinition => ({ kind: "WIRED TEXTO EXTRA", sections });

/** Fonte que começa em todos os mobis ou usuários do quarto. */
const furniInRoom = (title: string): SourceSection => ({
	kind: "source",
	title,
	sources: ["furni.900", ...FURNI_SOURCES],
});
const usersInRoom = (title: string): SourceSection => ({
	kind: "source",
	title,
	sources: ["users.900", ...USER_SOURCES],
});

/** Número que também pode vir de uma variável, com o tipo Contexto escolhido no painel. */
const contextReference = (title: string, value: number, min: number, max: number): ReferenceSection => ({
	kind: "reference",
	title,
	...REFERENCE_SOURCES,
	target: "context",
	value,
	min,
	max,
});
/** O mesmo número, nas janelas com uma lista só de mobis escolhidos. */
const SINGLE_PICK_REFERENCE = { ...VARIABLE_SOURCES, furni: SINGLE_PICK_SOURCES };

const PLACEHOLDER_NAME: WiredSection = {
	kind: "name",
	title: "wiredfurni.params.texts.placeholder_name",
	mark: "$",
};
/** Um item só ou vários, com o texto que separa um do outro. */
const placeholderType = (one: string, many: string, manyDisabledWhen?: When): WiredSection => ({
	kind: "choice",
	title: "wiredfurni.params.texts.placeholder_type",
	options: [
		`wiredfurni.params.texts.placeholder_type.${one}`,
		{
			key: `wiredfurni.params.texts.placeholder_type.${many}`,
			field: { kind: "text", title: "wiredfurni.params.texts.select_delimiter", maxLength: 5, width: 63 },
			disabledWhen: manyDisabledWhen,
		},
	],
});
/** Número ou texto. O texto só vale com uma variável que tem um texto associado. */
const variableMode = (title: string): WiredSection => ({
	kind: "choice",
	title,
	options: [
		"wiredfurni.params.texts.variable_display_type.1",
		{
			key: "wiredfurni.params.texts.variable_display_type.2",
			note: "wiredfurni.params.texts.variable_display_type.2.info",
			faintNote: true,
			disabledWhen: { "variable.text": ["", "off"] },
		},
	],
});
/** Variável de contexto que recebe um valor. */
const CONTEXT_VARIABLE: SectionOf<"variable"> = {
	id: "variable",
	kind: "variable",
	title: "wiredfurni.params.variables.variable_selection",
	targets: ["context"],
	initial: "context",
	requires: "write",
};

/** "Pagamento" e "Recompensa" de um contrato: o que é e quanto, com a caixa que ativa. */
const contractSide = (id: "payment" | "reward"): WiredSection => ({
	id,
	kind: "group",
	title: `wiredfurni.params.custom_contract.${id}`,
	check: `wiredfurni.params.custom_contract.enable_${id}`,
	folded: true,
	sections: [
		{
			id: `${id}Type`,
			kind: "choice",
			title: "wiredfurni.params.custom_contract.element_type_selection",
			options: [0, 1].map((type) => `wiredfurni.params.custom_contract.element_type_selection.${type}`),
			columns: 2,
			disabledWhen: { [id]: ["off"] },
		},
		{
			...contextReference("wiredfurni.params.custom_contract.amount_selection", 1, 1, 100000),
			disabledWhen: { [id]: ["off"] },
		},
	],
});
/** Os mobis de cada lado, que só valem com o tipo "Mobi". */
const contractFurni = (id: "payment" | "reward"): WiredSection => ({
	kind: "source",
	title: `wiredfurni.params.sources.furni.title.${id}`,
	sources: FURNI_SOURCES,
	disabledWhen: [{ [id]: ["off"] }, { [`${id}Type`]: [0] }],
});

const contextMenu = (key: string) => `wiredfurni.context_menu.${key}`;
const restriction = (id: string) => contextMenu(`restrictions.${id}`);
/** Restrição com a lista de quem ela aceita ao lado. */
const restrictionList = (id: string, options: string[]): CheckOption => ({
	key: restriction(id),
	field: { kind: "select", options: options.map((option) => ({ id: option, key: restriction(`${id}.${option}`) })) },
	beside: true,
});
/** O menu de um usuário também aceita o clicado como fonte, mas não as variáveis de mobi. */
const CONTEXT_MENU_SOURCES = {
	sources: { global: ["global"], furni: ["furni.0"], user: ["users.0", "users.11"] },
};
const CONTEXT_MENU_TARGETS: VariableTarget[] = ["global", "furni", "user"];
/** Condição de visibilidade ou de habilitação de um botão do menu de contexto. */
const CONTEXT_MENU_CONDITION: WiredSection[] = [
	{
		id: "variable",
		kind: "variable",
		title: "wiredfurni.predicate.variable",
		targets: CONTEXT_MENU_TARGETS,
		initial: "user",
		error: "wiredfurni.error.context_menu.invalid_predicate",
	},
	{
		kind: "source",
		title: "wiredfurni.params.sources.merged.title.variables",
		untitled: true,
		...CONTEXT_MENU_SOURCES,
		shownWhen: { windowTarget: ["furni", "user"] },
		joined: true,
	},
	{
		id: "mode",
		kind: "select",
		title: "wiredfurni.params.comparison_selection",
		untitled: true,
		options: ["exists", "absent", "matches"].map((id) => ({ id, key: `wiredfurni.predicate.${id}` })),
		joined: true,
	},
	{
		id: "comparison",
		kind: "select",
		title: "wiredfurni.params.comparison_selection",
		untitled: true,
		options: ["<", "<=", "=", "!=", ">=", ">"].map((text) => ({ id: text, text })),
		initial: 2,
		shownWhen: { mode: ["matches"] },
		joined: true,
	},
	{
		kind: "reference",
		title: "wiredfurni.predicate.value",
		...CONTEXT_MENU_SOURCES,
		target: "global",
		targets: CONTEXT_MENU_TARGETS,
		shownWhen: { mode: ["matches"] },
	},
];

const projectile = (key: string) => `wiredfurni.params.projectile.${key}`;
/** Variáveis internas do projétil, na ordem do jogo. As que têm explicação são interceptáveis. */
const PROJECTILE_VARIABLES = [
	{ id: 0, name: "animation.tiles_travelled", note: true },
	{ id: 1, name: "animation.user_collisions", note: true },
	{ id: 2, name: "animation.furni_collisions", note: true },
	{ id: 7, name: "animation.position" },
	{ id: 3, name: "animation.position.x" },
	{ id: 4, name: "animation.position.y" },
	{ id: 5, name: "animation.position.altitude" },
	{ id: 6, name: "animation.is_travelling", note: true },
];
const WITHOUT_DIRECTION: When = { direction: ["off"] };
const WITHOUT_TIME: When = { time: ["off"] };

export const EXTRAS: Record<string, WiredWindowDefinition> = {
	wf_xtra_exec_in_order: extra(),
	wf_xtra_unseen: extra(),
	wf_xtra_mov_no_animation: extra(),

	wf_xtra_anim_time: {
		kind: "WIRED EXTRA - TEMPO DE ANIMAÇÃO",
		hideName: true,
		sections: [
			{ kind: "amount", title: "wiredfurni.params.setanimationtime2", min: 50, max: 2000, initial: 500, step: 50 },
		],
	},
	wf_xtra_execution_limit: extra(
		{ kind: "slider", value: "wiredfurni.params.setexecutions", min: 1, max: 100, initial: 100 },
		{ kind: "slider", value: "wiredfurni.params.settimewindow", min: 0.5, max: 10, initial: 0.5, step: 0.5 },
	),
	wf_xtra_random: extra(
		{ kind: "slider", value: "wiredfurni.params.pickamount", min: 1, max: 100, initial: 1 },
		{ kind: "slider", value: "wiredfurni.params.skipactions", max: 100 },
	),
	wf_xtra_or_eval: extra(
		{ kind: "info", text: "wiredfurni.params.cond_eval.note", folded: false },
		{
			kind: "choice",
			title: "wiredfurni.params.eval_mode",
			options: [
				...[0, 1, 2, 3].map((mode) => `wiredfurni.params.eval_mode.${mode}`),
				...[0, 1, 2].map((mode) => ({
					key: `wiredfurni.params.eval_mode.cmp.${mode}`,
					field: { kind: "numbers" as const, fields: [{ min: 0, max: 1000, initial: 0 }], width: 43 },
					beside: true as const,
				})),
			],
			initial: 1,
		},
		{ kind: "picks" },
	),

	wf_xtra_mov_carry_users: extra(
		{
			kind: "choice",
			title: "wiredfurni.params.carry_mode",
			options: [0, 1].map((mode) => `wiredfurni.params.carry_mode.${mode}`),
		},
		usersInRoom("wiredfurni.params.sources.users.title.carry"),
	),
	wf_xtra_mov_physics: extra(
		{
			kind: "checks",
			title: "wiredfurni.params.select_options",
			options: ["keep_altitude", "move_through_furni", "move_through_users", "block_by_furni"].map(
				(option) => `wiredfurni.params.movephysics.${option}`,
			),
			checked: ["wiredfurni.params.movephysics.keep_altitude"],
		},
		{
			kind: "advanced",
			sections: [
				furniInRoom("wiredfurni.params.sources.furni.title.physics.0"),
				furniInRoom("wiredfurni.params.sources.furni.title.physics.1"),
				usersInRoom("wiredfurni.params.sources.users.title.physics.0"),
			],
		},
	),
	wf_xtra_mov_curve: {
		kind: "ADD-ON WIRED",
		sections: [
			{
				...contextReference("wiredfurni.params.jump_strength", 160, -1000, 1000),
				sources: SINGLE_PICK_REFERENCE,
				initial: { furni: "furni.100" },
			},
		],
	},
	wf_xtra_rotate_to_dir: {
		kind: "ADD-ON WIRED",
		width: 310,
		sections: [
			{ kind: "info", text: projectile("usage_info"), folded: false },
			{
				id: "direction",
				kind: "group",
				title: projectile("direction"),
				check: projectile("new_direction_enabled"),
				checked: true,
				plain: true,
				folded: false,
				sections: [
					{
						id: "system",
						kind: "select",
						title: projectile("directional_system"),
						options: [0, 1, 2, 3].map((system) => ({
							id: String(system),
							key: projectile(`directional_system.${system}`),
							image: `direction-${system}`,
						})),
						initial: 1,
						beside: true,
						disabledWhen: WITHOUT_DIRECTION,
					},
					{
						id: "shooter",
						kind: "checks",
						options: [
							{
								key: projectile("change_shooter_direction"),
								field: { kind: "checks", options: [projectile("bunny_hop")], checked: true },
							},
						],
						checked: [projectile("change_shooter_direction")],
						disabledWhen: WITHOUT_DIRECTION,
					},
				],
			},
			{
				kind: "group",
				title: projectile("animation_trajectory"),
				folded: true,
				sections: [
					{
						kind: "choice",
						title: projectile("animation_trajectory.trajectory"),
						options: [
							{
								key: projectile("animation_trajectory.trajectory.0"),
								note: projectile("animation_trajectory.trajectory.0.info"),
							},
							{
								key: projectile("animation_trajectory.trajectory.1"),
								field: {
									kind: "numbers",
									fields: [
										{ key: projectile("animation_trajectory.trajectory.1.extra"), min: -1000, max: 1000, initial: 50 },
									],
								},
							},
						],
						initial: 1,
					},
					{
						id: "distance",
						kind: "choice",
						title: projectile("animation_trajectory.distance"),
						options: [0, 1, 2].map((distance) => projectile(`animation_trajectory.distance.${distance}`)),
					},
					{
						...contextReference(projectile("animation_trajectory.distance_selection"), 1, -64, 64),
						sources: SINGLE_PICK_REFERENCE,
						initial: {},
						disabledWhen: { distance: [0] },
					},
				],
			},
			{
				id: "time",
				kind: "group",
				title: projectile("animation_time"),
				check: projectile("override_animation_time"),
				folded: true,
				sections: [
					{
						...contextReference(projectile("time_per_tile"), 100, 1, 100000),
						sources: SINGLE_PICK_REFERENCE,
						initial: {},
						disabledWhen: WITHOUT_TIME,
					},
					{
						kind: "checks",
						title: projectile("distance_options"),
						options: ["distance_x", "distance_y", "distance_z"].map(projectile),
						checked: ["distance_x", "distance_y"].map(projectile),
						disabledWhen: WITHOUT_TIME,
					},
					{
						kind: "numbers",
						title: projectile("increase_speed.title"),
						fields: [{ key: projectile("increase_speed"), min: 0, max: 100000, initial: 4 }],
						disabledWhen: WITHOUT_TIME,
					},
				],
			},
			{ kind: "slider", value: projectile("rotation_offset"), max: 7, folded: true },
			{
				kind: "checks",
				title: projectile("projectile.variables"),
				options: PROJECTILE_VARIABLES.map(({ id, name, note }) => ({
					key: projectile(`variable.${id}`),
					field: { kind: "copy", text: name },
					beside: true,
					note: note ? projectile(`variable.${id}.extra`) : undefined,
				})),
				folded: true,
			},
			{
				kind: "advanced",
				split: true,
				sections: [
					{
						kind: "source",
						title: "wiredfurni.params.sources.furni.title.projectile",
						sources: ["furni.901", ...SINGLE_PICK_SOURCES],
					},
					{
						...USERS,
						title: "wiredfurni.params.sources.users.title.shooter",
						disabledWhen: [WITHOUT_DIRECTION, { shooter: ["off"] }],
					},
				],
			},
		],
	},

	wf_xtra_text_input_variable: textExtra(
		{ kind: "name", title: "wiredfurni.params.texts.capturer_name", mark: "#" },
		CONTEXT_VARIABLE,
		variableMode("wiredfurni.params.texts.variable_input_type"),
	),
	wf_xtra_text_output_furni_name: textExtra(PLACEHOLDER_NAME, placeholderType("furni.1", "furni.2"), {
		...PICKED_FURNI,
		initial: "furni.0",
	}),
	wf_xtra_text_output_username: textExtra(PLACEHOLDER_NAME, placeholderType("user.1", "user.2"), {
		kind: "advanced",
		sections: [USERS],
	}),
	wf_xtra_text_output_variable: textExtra(
		PLACEHOLDER_NAME,
		{
			id: "variable",
			kind: "variable",
			title: "wiredfurni.params.variables.variable_selection",
			targets: ["furni", "user", "global", "context"],
			initial: "user",
			requires: "value",
		},
		variableMode("wiredfurni.params.texts.variable_display_type"),
		placeholderType("1", "2", { origin: ["global", "context"] }),
		{
			id: "origin",
			kind: "source",
			title: "wiredfurni.params.sources.merged.title.variables",
			sources: SINGLE_PICK_REFERENCE,
			initial: { furni: "furni.100" },
		},
	),

	wf_xtra_scan_chest_furni_by_type: {
		kind: "WIRED SCANNER EXTRA",
		sections: [
			{ kind: "info", text: "wiredfurni.params.chest_item_type_scanner.info", folded: false },
			CONTEXT_VARIABLE,
			{
				kind: "choice",
				title: "wiredfurni.params.chest_item_type_scanner",
				options: [0, 1].map((mode) => `wiredfurni.params.chest_item_type_scanner.${mode}`),
				folded: true,
			},
			{ kind: "source", title: "wiredfurni.params.sources.furni.title.item_types", sources: FURNI_SOURCES },
			CHESTS,
		],
	},
	wf_xtra_context_menu_item: {
		kind: "WIRED EXTRA GLOBAL",
		width: 286,
		targets: { options: ["furni", "user"], initial: "user" },
		sections: [
			{
				id: "buttonId",
				kind: "text",
				title: contextMenu("id"),
				maxLength: 32,
				identifier: true,
			},
			{
				kind: "text",
				title: contextMenu("text"),
				tooltip: contextMenu("text.tooltip"),
				maxLength: 100,
				required: { with: "buttonId", error: "wiredfurni.error.context_menu.invalid_text" },
			},
			{
				kind: "checks",
				title: contextMenu("restrictions.furni"),
				shownWhen: { windowTarget: ["furni"] },
				options: ["floor", "wall"].map(restriction),
				checked: ["floor", "wall"].map(restriction),
				loose: true,
			},
			{
				kind: "checks",
				title: contextMenu("restrictions.users"),
				shownWhen: { windowTarget: ["user"] },
				options: [
					restrictionList("user", ["everyone", "team", "other_teams", "others", "me"]),
					restrictionList("pet", ["all", "mine", "others"]),
					restriction("bot"),
				],
				checked: ["user", "pet", "bot"].map(restriction),
				loose: true,
			},
			{ kind: "conditions", title: contextMenu("visibility"), empty: contextMenu("conditions.always_visible") },
			{ kind: "conditions", title: contextMenu("enabled"), empty: contextMenu("conditions.always_enabled") },
		],
		condition: CONTEXT_MENU_CONDITION,
	},
	wf_xtra_custom_contract: {
		...extra(
			{ kind: "info", text: "wiredfurni.params.custom_contract.usage_warning", warning: true, folded: false },
			contractSide("payment"),
			contractSide("reward"),
			{ kind: "advanced", split: true, sections: [contractFurni("payment"), contractFurni("reward")] },
		),
		width: 286,
	},
	wf_xtra_var_web_api: {
		kind: "COMPLEMENTO GLOBAL DE VARIÁVEL",
		width: 334,
		link: "wiredfurni.params.web_api.link",
		sections: [
			{ kind: "info", text: "wiredfurni.params.web_api.usage_info", warning: true, folded: false },
			{ kind: "key", title: "wiredfurni.params.web_api.read.title" },
			{ kind: "key", title: "wiredfurni.params.web_api.write.title" },
			{
				kind: "checks",
				title: "wiredfurni.params.web_api.permissions",
				options: [
					{
						// O jogo só libera a caixa depois que a chave de escrita existe.
						key: "wiredfurni.params.web_api.permissions.bulk_delete",
						note: "wiredfurni.params.web_api.permissions.bulk_delete.info",
						locked: true,
					},
				],
			},
		],
	},
};
