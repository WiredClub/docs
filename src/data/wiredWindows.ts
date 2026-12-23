// Descreve o conteúdo de cada janela de Wired mostrada por <WiredWindow />.
//
// Os textos ficam em wired-texts.json, gerado a partir dos textos oficiais do
// jogo (`npm run update-wired-texts`). Aqui entram só as chaves deles, então a
// mesma descrição serve para qualquer idioma do Habbo.

export type VariableTarget = "furni" | "user" | "global" | "context";

/** Chave de `wiredfurni.params.sources.*`, como `furni.0` ou `users.200`. */
export type SourceKey = string;

/** Opção com texto oficial (`key`) ou com um texto que o jogo não traduz (`text`). */
export type WiredOption = { id: string; key: string } | { id: string; text: string };

/** `write`: o valor pode ser alterado. `remove`: a variável pode ser removida. */
export type VariableAccess = "write" | "remove";

export interface SourceSection {
	kind: "source";
	title: string;
	/** Uma lista fixa de fontes ou uma lista para cada tipo de variável da janela. */
	sources: SourceKey[] | Partial<Record<VariableTarget, SourceKey[]>>;
	/** Fonte que vem escolhida. Sem ela, vale a primeira da lista. */
	initial?: SourceKey;
}

export type WiredSection =
	| {
			kind: "variable";
			title: string;
			targets: VariableTarget[];
			initial: VariableTarget;
			/** O que a variável precisa permitir. As que não permitem aparecem apagadas. */
			requires?: VariableAccess;
	  }
	| {
			kind: "select";
			title: string;
			options: WiredOption[];
			/** Opções que só aparecem depois de "... mostrar avançado". */
			advanced?: WiredOption[];
			/** Opções que não usam o Valor referência e o desativam. */
			withoutOperand?: string[];
			/** Caixas de marcar logo abaixo da lista, na mesma seção. */
			checks?: string[];
	  }
	/** Escolha única. `initial` é a posição da opção que vem marcada. */
	| { kind: "choice"; title: string; options: string[]; initial?: number; columns?: 2 }
	/** Número inteiro com campo e barra deslizante. */
	| { kind: "amount"; title: string; min: number; max: number; initial: number }
	| {
			kind: "reference";
			title: string;
			initial: VariableTarget;
			sources: Record<VariableTarget, SourceKey[]>;
	  }
	| {
			kind: "checks";
			title: string;
			options: string[];
			/** Aviso que o jogo mostra ao marcar uma das caixas. */
			confirm?: { title: string; body: string };
	  }
	/** "Selecionar Mobi [0/20]", com a instrução de como escolher. */
	| { kind: "picks" }
	| { kind: "delay" }
	/** Fontes escondidas atrás de "Mostrar configurações avançadas". */
	| { kind: "advanced"; sections: SourceSection[] }
	| SourceSection;

/** Dados de um tipo de seção, como `SectionOf<"choice">`. */
export type SectionOf<K extends WiredSection["kind"]> = Extract<WiredSection, { kind: K }>;

export interface WiredWindowDefinition {
	/** Primeira linha do título da janela, como aparece no jogo. */
	kind: string;
	sections: WiredSection[];
}

/** Fontes em que o jogador escolhe mobis no quarto, na ordem das duas listas. */
export const PICKED_SOURCES: SourceKey[] = ["furni.100", "furni.101"];
export const MAX_PICKED_FURNI = 20;

const FURNI_SOURCES = ["furni.0", "furni.100", "furni.101", "furni.200", "furni.201"];
const USER_SOURCES = ["users.0", "users.200", "users.201"];

const PICKED_FURNI: SourceSection = {
	kind: "source",
	title: "wiredfurni.params.sources.furni.title",
	sources: ["furni.0", "furni.100", "furni.200", "furni.201"],
	initial: "furni.100",
};
const USERS: SourceSection = {
	kind: "source",
	title: "wiredfurni.params.sources.users.title",
	sources: USER_SOURCES,
};

const TEAMS: WiredSection = {
	kind: "choice",
	title: "wiredfurni.params.team",
	options: [1, 2, 3, 4].map((id) => `wiredfurni.params.team.${id}`),
	columns: 2,
};
const SCORE: WiredSection[] = [
	{ kind: "amount", title: "wiredfurni.params.setpoints2", min: 1, max: 1000, initial: 5 },
	{
		kind: "choice",
		title: "wiredfurni.params.points_operation",
		options: ["wiredfurni.params.points_operation.0", "wiredfurni.params.points_operation.1"],
	},
];

/** Janela que só pede os mobis, o atraso e a fonte dos mobis. */
const FURNI_EFFECT: WiredWindowDefinition = {
	kind: "EFEITO WIRED",
	sections: [{ kind: "picks" }, { kind: "delay" }, { kind: "advanced", sections: [PICKED_FURNI] }],
};
/** Janela que só pede o atraso e a fonte dos usuários. */
const USER_EFFECT: WiredWindowDefinition = {
	kind: "EFEITO WIRED",
	sections: [{ kind: "delay" }, { kind: "advanced", sections: [USERS] }],
};

const operation = (id: number): WiredOption => ({
	id: String(id),
	key: `wiredfurni.params.variables.operation.${id}`,
});

// O jogo mostra estas operações em inglês, sem uma chave nos textos oficiais.
const BIT_OPERATIONS = [
	"Get Bit",
	"Set Bit",
	"Clear Bit",
	"Toggle Bit",
	"Next Low Bit (Inclusive)",
	"Next High Bit (Inclusive)",
	"Previous Low Bit (Inclusive)",
	"Previous High Bit (Inclusive)",
	"Next Low Bit (Exclusive)",
	"Next High Bit (Exclusive)",
	"Previous Low Bit (Exclusive)",
	"Previous High Bit (Exclusive)",
].map((text): WiredOption => ({ id: text, text }));

export const WIRED_WINDOWS: Record<string, WiredWindowDefinition> = {
	wf_act_change_var_val: {
		kind: "EFEITO WIRED",
		sections: [
			{
				kind: "variable",
				title: "wiredfurni.params.variables.variable_selection",
				targets: ["furni", "user", "global", "context"],
				initial: "user",
				requires: "write",
			},
			{
				kind: "select",
				title: "wiredfurni.params.variables.operation",
				options: [0, 1, 2, 3, 4, 5, 6].map(operation),
				advanced: [
					...[40, 41, 50, 60, 100, 101, 102, 103, 104, 105, 110].map(operation),
					...BIT_OPERATIONS,
				],
				// Valor absoluto, Bitwise NOT e Bit count.
				withoutOperand: ["60", "103", "110"],
			},
			{
				kind: "reference",
				title: "wiredfurni.params.variables.reference_value",
				initial: "global",
				sources: {
					furni: FURNI_SOURCES,
					user: USER_SOURCES,
					global: ["global"],
					context: ["context"],
				},
			},
			{ kind: "delay" },
			{
				kind: "source",
				title: "wiredfurni.params.sources.merged.title.variables_destination",
				sources: {
					furni: FURNI_SOURCES,
					user: USER_SOURCES,
					global: ["global"],
					context: ["context"],
				},
			},
		],
	},

	wf_act_remove_var: {
		kind: "EFEITO WIRED",
		sections: [
			{
				kind: "variable",
				title: "wiredfurni.params.variables.variable_selection",
				targets: ["furni", "user", "context"],
				initial: "user",
				requires: "remove",
			},
			{ kind: "delay" },
			{
				kind: "source",
				title: "wiredfurni.params.sources.merged.title.variables",
				sources: {
					furni: ["furni.0", "furni.100", "furni.200", "furni.201"],
					user: USER_SOURCES,
					context: ["context"],
				},
			},
		],
	},

	wf_act_send_signal: {
		kind: "EFEITO WIRED",
		sections: [
			{
				kind: "checks",
				title: "wiredfurni.params.signal.send_options",
				options: ["wiredfurni.params.signal.split_furni", "wiredfurni.params.signal.split_users"],
				confirm: {
					title: "wiredfurni.params.signal_warning.title",
					body: "wiredfurni.params.signal_warning.desc",
				},
			},
			{ kind: "picks" },
			{ kind: "delay" },
			{
				kind: "advanced",
				sections: [
					{
						kind: "source",
						title: "wiredfurni.params.sources.furni.title.signal_antenna",
						sources: FURNI_SOURCES,
						initial: "furni.100",
					},
					{
						kind: "source",
						title: "wiredfurni.params.sources.furni.title.signal_forward",
						sources: FURNI_SOURCES,
						initial: "furni.200",
					},
					{
						kind: "source",
						title: "wiredfurni.params.sources.users.title.signal_forward",
						sources: USER_SOURCES,
						initial: "users.200",
					},
				],
			},
		],
	},

	wf_act_call_stacks: FURNI_EFFECT,
	wf_act_chase: FURNI_EFFECT,
	wf_act_flee: FURNI_EFFECT,
	wf_act_toggle_to_rnd: FURNI_EFFECT,

	wf_act_leave_team: USER_EFFECT,
	wf_act_unfreeze: USER_EFFECT,

	wf_act_toggle_state: {
		kind: "EFEITO WIRED",
		sections: [
			{
				kind: "choice",
				title: "wiredfurni.params.toggletype_selection",
				options: ["wiredfurni.params.toggletype.0", "wiredfurni.params.toggletype.1"],
			},
			...FURNI_EFFECT.sections,
		],
	},

	wf_act_control_clock: {
		kind: "EFEITO WIRED",
		sections: [
			{
				kind: "choice",
				title: "wiredfurni.params.clock_control",
				options: [0, 1, 2, 3, 4].map((id) => `wiredfurni.params.clock_control.${id}`),
			},
			...FURNI_EFFECT.sections,
		],
	},

	wf_act_teleport_to: {
		kind: "EFEITO WIRED",
		sections: [
			{
				kind: "checks",
				title: "wiredfurni.params.teleport.options",
				options: ["wiredfurni.params.teleport.options.0"],
			},
			{ kind: "picks" },
			{ kind: "delay" },
			{ kind: "advanced", sections: [PICKED_FURNI, USERS] },
		],
	},

	wf_act_teleport_to_room: {
		kind: "EFEITO WIRED",
		sections: [{ kind: "picks" }, { kind: "delay" }, { kind: "advanced", sections: [PICKED_FURNI, USERS] }],
	},

	wf_act_user_to_furni: {
		kind: "EFEITO WIRED",
		sections: [
			{
				kind: "choice",
				title: "wiredfurni.params.user_move.walkmode",
				options: [0, 1, 2].map((id) => `wiredfurni.params.user_move.walkmode.${id}`),
			},
			{ kind: "picks" },
			{ kind: "delay" },
			{ ...PICKED_FURNI, title: "wiredfurni.params.sources.furni.title.mv.1" },
			{ ...USERS, title: "wiredfurni.params.sources.furni.title.mv_user2" },
		],
	},

	wf_act_furni_to_furni: {
		kind: "EFEITO WIRED",
		sections: [
			{ kind: "delay" },
			{ kind: "source", title: "wiredfurni.params.sources.furni.title.mv.0", sources: FURNI_SOURCES },
			{
				kind: "source",
				title: "wiredfurni.params.sources.furni.title.mv.1",
				sources: FURNI_SOURCES,
				initial: "furni.100",
			},
		],
	},

	wf_act_furni_to_user: {
		kind: "EFEITO WIRED",
		sections: [
			{ kind: "picks" },
			{ kind: "delay" },
			{ ...PICKED_FURNI, title: "wiredfurni.params.sources.furni.title.mv.0" },
			{ ...USERS, title: "wiredfurni.params.sources.furni.title.mv_user" },
		],
	},

	wf_act_freeze: {
		kind: "EFEITO WIRED",
		sections: [
			{
				kind: "select",
				title: "wiredfurni.params.freeze.effect_selection",
				options: [0, 1, 2, 3, 4].map((id) => ({
					id: String(id),
					key: `wiredfurni.params.freeze.effect.${id}`,
				})),
				checks: ["wiredfurni.params.freeze.cancel_on_teleport"],
			},
			...USER_EFFECT.sections,
		],
	},

	wf_act_join_team: {
		kind: "EFEITO WIRED",
		sections: [
			TEAMS,
			{
				kind: "choice",
				title: "wiredfurni.params.choose_type",
				options: [0, 1, 2].map((id) => `wiredfurni.params.team_type.${id}`),
			},
			...USER_EFFECT.sections,
		],
	},

	wf_act_give_score: {
		kind: "EFEITO WIRED",
		sections: [...SCORE, ...USER_EFFECT.sections],
	},

	wf_act_give_score_tm: {
		kind: "EFEITO WIRED",
		sections: [...SCORE, TEAMS, { kind: "delay" }],
	},
};

// ── Lista de variáveis ─────────────────────────────────────────────────
//
// Conferida no jogo em 23/12/2026, na ordem em que as listas aparecem.
// `wired_club` é um exemplo de variável criada pelo usuário. As inteligentes
// (`~`) só aparecem no jogo quando o mobi correspondente está no quarto.

export interface WiredVariable {
	/** Nome mostrado na lista. Dentro de um grupo, é só o final do nome completo. */
	name: string;
	access: VariableAccess[];
	children?: WiredVariable[];
}

type Child = string | WiredVariable;

const variable =
	(...access: VariableAccess[]) =>
	(name: string, children?: Child[]): WiredVariable => ({
		name,
		access,
		children: children?.map((child) => (typeof child === "string" ? { name: child, access } : child)),
	});

const readOnly = variable();
const writable = variable("write");
const removable = variable("remove");
const full = variable("write", "remove");

export const WIRED_VARIABLES: Record<VariableTarget, WiredVariable[]> = {
	furni: [
		full("wired_club"),
		readOnly("~area_hide", [
			removable("hiding_wallitems"),
			removable("inverted"),
			removable("is_invisible_furni"),
			writable("length"),
			writable("root_x"),
			writable("root_y"),
			writable("width"),
		]),
		readOnly("~clock", ["is_game_aware", writable("pulse_count"), "state"]),
		readOnly("~walk_helper", [removable("is_multi_walk")]),
		readOnly("@id"),
		readOnly("@class_id"),
		readOnly("@height"),
		writable("@state"),
		writable("@position", ["x", "y"]),
		writable("@rotation"),
		writable("@altitude"),
		readOnly("@is_invisible"),
		writable("@occupation"),
		readOnly("@type"),
		readOnly("@is_stackable"),
		readOnly("@can_stand_on"),
		readOnly("@can_sit_on"),
		readOnly("@can_lay_on"),
		readOnly("@dimensions", ["x", "y"]),
		readOnly("@owner_id"),
		writable("@wallitem_offset"),
		readOnly("@projectile", [
			readOnly("animation", [
				"tiles_travelled",
				"user_collisions",
				"furni_collisions",
				readOnly("position", ["x", "y", "altitude"]),
				"is_travelling",
			]),
		]),
	],
	user: [
		full("wired_club"),
		readOnly("@index"),
		readOnly("@type"),
		readOnly("@gender"),
		readOnly("@level"),
		readOnly("@achievement_score"),
		readOnly("@is_hc"),
		readOnly("@has_rights"),
		readOnly("@is_group_admin"),
		readOnly("@is_owner"),
		writable("@position", ["x", "y"]),
		writable("@direction"),
		readOnly("@altitude"),
		readOnly("@team", [writable("score"), "color", "type"]),
		full("@handitem"),
		readOnly("@effect"),
		readOnly("@is_frozen"),
		readOnly("@is_muted"),
		readOnly("@is_trading"),
		readOnly("@is_camera_controlled"),
		writable("@wired_effect"),
		readOnly("@favourite_group_id"),
		readOnly("@dance"),
		readOnly("@sign"),
		readOnly("@is_idle"),
		readOnly("@room_entry", ["method", "teleport_id"]),
		readOnly("@user_id"),
		readOnly("@pet_id"),
		readOnly("@bot_id"),
		readOnly("@transaction", [
			"in_trade",
			"start_time",
			"contract_id",
			"state",
			"can_accept",
			"current_multiplier",
		]),
	],
	global: [
		full("wired_club"),
		readOnly("@furni_count"),
		readOnly("@user_count"),
		readOnly("@wired_timer"),
		readOnly(
			"@teams",
			["red", "green", "blue", "yellow"].map((team) => readOnly(team, [writable("score"), "size"])),
		),
		readOnly("@room_id"),
		readOnly("@group_id"),
		readOnly("@current_time", [
			"milliseconds_of_seconds",
			"seconds_of_minute",
			"minute_of_hour",
			"hour_of_day",
			"day_of_week",
			"day_of_month",
			"day_of_year",
			"week_of_year",
			"month_of_year",
			"year",
		]),
	],
	context: [
		full("wired_club"),
		readOnly("@selector_furni_count"),
		readOnly("@selector_user_count"),
		readOnly("@signal_furni_count"),
		readOnly("@signal_user_count"),
		readOnly("@event", [
			readOnly("signal", ["antenna_id"]),
			readOnly("chat", ["type", "style"]),
			readOnly("link", ["source_room_id"]),
			readOnly("variable_update", [
				"box_id",
				"change_type",
				"old_value",
				"new_value",
				"difference",
				"change_origin",
			]),
			readOnly("transaction_complete", [
				"multiplier",
				readOnly("deposit", ["furni_count", "coins_count"]),
				readOnly("withdrawal", ["furni_count", "coins_count"]),
			]),
			readOnly("transaction_failed", ["reason"]),
		]),
	],
};
