// Janelas dos Efeitos.

import {
	BOT_NAME,
	BOTS,
	CHESTS,
	DIRECTIONS,
	FURNI_SOURCES,
	handItems,
	LINK_TOWER,
	numbered,
	PICKED_FURNI,
	REFERENCE_SOURCES,
	SINGLE_PICK_SOURCES,
	TEAMS,
	USER_EFFECT_FURNI,
	USER_EFFECT_LIST,
	USER_SOURCES,
	USERS,
	VARIABLE_SOURCES,
} from "./parts";
import type { ChoiceGroup, NumberField, WiredOption, WiredSection, WiredWindowDefinition } from "./types";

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

const BUBBLE_WIDTH: WiredSection = {
	kind: "select",
	title: "wiredfurni.params.show_message.bubble_width.title",
	options: numbered("show_message.bubble_width", [-1, 0, 1, 2]),
	folded: true,
};

/** O que o bot fala: a mensagem, a forma de falar e a largura do balão. */
const botSpeech = (choice: ChoiceGroup): WiredSection[] => [
	BOT_NAME,
	{
		kind: "text",
		title: "wiredfurni.params.message",
		maxLength: 400,
		multiline: { height: 39, editor: true },
		choice,
		checks: ["wiredfurni.params.bot_talk.hide_bot_name"],
	},
	BUBBLE_WIDTH,
];

/** Janela que leva um bot até os mobis. */
const BOT_TO_FURNI: WiredWindowDefinition = {
	kind: "EFEITO WIRED",
	sections: [
		BOT_NAME,
		{ kind: "picks" },
		{ kind: "delay" },
		{ kind: "advanced", sections: [PICKED_FURNI, BOTS] },
	],
};

/** Aumentar, diminuir ou configurar o valor. */
const OPERATOR: WiredSection = {
	kind: "choice",
	title: "wiredfurni.params.choose_type",
	options: [0, 1, 2].map((id) => `wiredfurni.params.operator.${id}`),
};

/** Modo de recompensa, quantidade e pop-up: a parte igual dos dois efeitos de entregar do baú. */
const CHEST_REWARD: WiredSection[] = [
	{
		id: "mode",
		kind: "choice",
		title: "wiredfurni.params.rewarding_mode",
		options: [0, 1].map((id) => `wiredfurni.params.rewarding_mode.${id}`),
	},
	{
		kind: "reference",
		title: "wiredfurni.params.amount_to_give",
		...REFERENCE_SOURCES,
		target: "context",
		value: 1,
		min: 1,
		disabledWhen: { mode: [1] },
	},
	{
		kind: "text",
		title: "wiredfurni.reward_contract.reward_popup",
		placeholder: "wiredfurni.reward_contract.reward_popup.text.tooltip",
		maxLength: 200,
		multiline: { height: 44 },
		checks: ["wiredfurni.reward_contract.reward_popup.show_by_default"],
		checked: true,
	},
];
const CHEST_SOURCES: WiredSection[] = [
	{ kind: "delay" },
	CHESTS,
	{ ...USERS, title: "wiredfurni.params.sources.users.title.reward_user" },
];

/** Quem vê o efeito. "Todos" dispensa a seção "Visível para". */
const AUDIENCE: WiredSection = {
	id: "audience",
	kind: "select",
	title: "wiredfurni.params.furni_visualization.audience",
	options: [
		{ id: "0", key: "wiredfurni.params.furni_visualization.audience.selected_users" },
		{ id: "1", key: "wiredfurni.params.furni_visualization.audience.everyone" },
	],
	notice: {
		option: "1",
		title: "wiredfurni.params.furni_visualization.audience.everyone_info.title",
		body: "wiredfurni.params.furni_visualization.audience.everyone_info.body",
	},
};
const AUDIENCE_SOURCES: WiredSection[] = [
	{ kind: "delay" },
	{
		id: "target",
		kind: "source",
		title: "wiredfurni.params.sources.merged.title.target",
		sources: { furni: SINGLE_PICK_SOURCES, user: USER_SOURCES },
		initial: { furni: "furni.100" },
		target: "furni",
	},
	{
		...USERS,
		title: "wiredfurni.params.visualization.visibility_audience",
		disabledWhen: { audience: ["1"] },
	},
];

const HIGHLIGHT_COLORS = [
	["Amarelo", "#FFEF2E"],
	["Amarelo-ouro", "#FFB700"],
	["Laranja", "#FF8A00"],
	["Coral", "#FF5A36"],
	["Vermelho", "#FF3030"],
	["Rosa-escuro", "#FF3377"],
	["Rosa-choque", "#FF55BB"],
	["Magenta", "#F030D8"],
	["Roxo", "#B844FF"],
	["Violeta", "#7848FF"],
	["Azul-arroxeado", "#465CFF"],
	["Azul-vivo", "#248CFF"],
	["Azul-celeste", "#20BFFF"],
	["Ciano", "#20E5F0"],
	["Turquesa", "#18D9B0"],
	["Verde-esmeralda", "#20CC68"],
	["Verde-vivo", "#50E030"],
	["Verde-limão", "#A0ED20"],
	["Rosa-claro", "#FCA5DA"],
	["Marrom", "#BB8D59"],
];

const DATAFRAME_ROWS = 12;
/** Linha do Enviar Dataframe na Rede. Ela aparece quando o Número de linhas chega até ela. */
const dataframeRow = (row: number): WiredSection => ({
	kind: "row",
	number: row,
	shownWhen: { rows: Array.from({ length: DATAFRAME_ROWS - row + 1 }, (_, index) => String(row + index)) },
	sections: [
		{
			id: `mode${row}`,
			kind: "select",
			title: "wiredfurni.params.link.source",
			options: [
				{ id: "number", key: "wiredfurni.params.link.source.number" },
				{ id: "text", key: "wiredfurni.params.link.source.variable_text" },
				{ id: "message", key: "wiredfurni.params.link.source.message" },
			],
		},
		{
			kind: "reference",
			title: "wiredfurni.params.link.value",
			sources: VARIABLE_SOURCES,
			initial: { furni: "furni.200" },
			target: "context",
			textWhen: { [`mode${row}`]: ["text"] },
		},
	],
});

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
/** Operações de uma variável, com as que só aparecem depois de "... mostrar avançado". */
const OPERATIONS = {
	options: [0, 1, 2, 3, 4, 5, 6].map(operation),
	advanced: [...[40, 41, 50, 60, 100, 101, 102, 103, 104, 105, 110].map(operation), ...BIT_OPERATIONS],
};
/** Valor absoluto, Bitwise NOT e Bit count, que não usam outro valor. */
const NO_REFERENCE = { operation: ["60", "103", "110"] };

const cinematic = (key: string) => `wiredfurni.params.cinematic.${key}`;
const VIEWERS: WiredSection = { ...USERS, title: cinematic("viewers") };
/** Mobi ou usuário que a câmera mostra. */
const CAMERA_SUBJECT: WiredSection = {
	kind: "source",
	title: cinematic("subject"),
	sources: { furni: SINGLE_PICK_SOURCES, user: USER_SOURCES },
	initial: { furni: "furni.100" },
	target: "furni",
};
/** Efeitos de Câmera que podem ficar ativos, que só funcionam sob controle e que têm opções próprias. */
const FX_KEEPS_ACTIVE = [1, 2, 6, 9];
const FX_NEEDS_CONTROL = [2, 3, 9];
const FX = [0, 1, 2, 3, 4, 5, 6, 8, 9];
const FX_SHOCK = 5;
const FX_CLEAR = 8;
/** Mobi ou usuário que fala na cena. */
const SPEAKER: WiredSection = {
	kind: "source",
	title: cinematic("speech.speakers"),
	sources: { furni: SINGLE_PICK_SOURCES, user: USER_SOURCES },
	initial: { furni: "furni.100" },
	target: "user",
};
const trax = (key: string) => `wiredfurni.params.trax_sound.${key}`;
const darkness = (key: string) => `wiredfurni.params.darkness.${key}`;
const darknessValue = (key: string, value: number, min: number, max: number): WiredSection => ({
	kind: "reference",
	title: darkness(key),
	sources: VARIABLE_SOURCES,
	target: "context",
	value,
	min,
	max,
	disabledWhen: { action: [1] },
});
/** "Wired Club" é um exemplo de grupo do dono do Wired. */
const ownedGroups = (checks?: string[]): WiredSection => ({
	kind: "select",
	title: "wiredfurni.params.group.owned",
	options: [
		{ id: "0", key: "wiredfurni.params.group.select" },
		{ id: "example", text: "Wired Club" },
	],
	checks,
});
/** Cores do indicador da fala, na ordem do jogo. */
const SPEECH_COLORS = [
	["Azul", "#64B5F6"],
	["Verde", "#66CDAA"],
	["Amarelo", "#F3C447"],
	["Roxo", "#B39DDB"],
	["Vermelho", "#EF8F8F"],
	["Laranja", "#F3A261"],
	["Rosa", "#DD88BC"],
	["Ciano", "#4FCBD3"],
	["Branco", "#E5E9EF"],
];

const cameraZoom = (key: string): NumberField => ({ key: cinematic(key), min: 0.5, max: 16, initial: 2, decimal: true });
const cameraTime = (key: string, min = 0): NumberField => ({ key: cinematic(key), min, max: 20000, initial: 800 });

export const EFFECTS: Record<string, WiredWindowDefinition> = {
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
				id: "operation",
				kind: "select",
				title: "wiredfurni.params.variables.operation",
				...OPERATIONS,
			},
			{
				kind: "reference",
				title: "wiredfurni.params.variables.reference_value",
				...REFERENCE_SOURCES,
				target: "global",
				sameHolder: true,
				disabledWhen: NO_REFERENCE,
			},
			{ kind: "delay" },
			{
				kind: "source",
				title: "wiredfurni.params.sources.merged.title.variables_destination",
				sources: VARIABLE_SOURCES,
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
				options: numbered("freeze.effect", [0, 1, 2, 3, 4]),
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

	wf_act_bot_clothes: {
		kind: "EFEITO WIRED",
		sections: [
			BOT_NAME,
			{
				kind: "avatar",
				title: "wiredfurni.params.capture.figure",
				copy: "wiredfurni.params.capture.figure",
			},
			{ kind: "delay" },
			{ kind: "advanced", sections: [BOTS] },
		],
	},

	wf_act_bot_follow_avatar: {
		kind: "EFEITO WIRED",
		sections: [
			{
				...BOT_NAME,
				choice: { options: ["wiredfurni.params.start.following", "wiredfurni.params.stop.following"] },
			},
			{ kind: "delay" },
			{ kind: "advanced", sections: [BOTS, USERS] },
		],
	},

	wf_act_bot_give_handitem: {
		kind: "EFEITO WIRED",
		sections: [
			{ ...BOT_NAME, reveal: "wiredfurni.params.bot.usage" },
			{
				kind: "select",
				title: "wiredfurni.params.handitem",
				options: handItems([0, 2, 5, 7, 8, 9, 10, 27, 1126, 1127, 1128]),
				initial: 1,
				copy: "wiredfurni.params.capture.handitem",
			},
			{ kind: "delay" },
			{ kind: "advanced", sections: [BOTS, USERS] },
		],
	},

	wf_act_bot_move: BOT_TO_FURNI,
	wf_act_bot_teleport: BOT_TO_FURNI,

	wf_act_bot_talk: {
		kind: "EFEITO WIRED",
		sections: [
			...botSpeech({ options: ["wiredfurni.params.talk", "wiredfurni.params.shout"] }),
			{ kind: "delay" },
			{ kind: "advanced", sections: [BOTS] },
		],
	},

	wf_act_bot_talk_to_avatar: {
		kind: "EFEITO WIRED",
		sections: [
			...botSpeech({ options: ["wiredfurni.params.whisper", "wiredfurni.params.talk"], initial: 1 }),
			{ kind: "delay" },
			{ kind: "advanced", sections: [BOTS, USERS] },
		],
	},

	wf_act_pet_move: {
		kind: "WIRED EFEITO",
		sections: [
			{
				kind: "text",
				title: "wiredfurni.params.pet.name",
				tooltip: "wiredfurni.tooltip.pet.name",
				maxLength: 32,
			},
			{ kind: "delay" },
			PICKED_FURNI,
			{
				kind: "source",
				title: "wiredfurni.params.sources.users.title.pets",
				sources: ["users.0", "users.102", "users.200", "users.201"],
				initial: "users.102",
			},
		],
	},

	wf_act_move_rotate: {
		kind: "EFEITO WIRED",
		sections: [
			{
				kind: "choice",
				title: "wiredfurni.params.movefurni",
				options: [
					{ key: "wiredfurni.params.movefurni.0", wide: true },
					...DIRECTIONS,
					{ icon: "move-diagonal", label: "Setas para cima e para a esquerda e para baixo e para a direita" },
					{ icon: "move-vertical", label: "Setas para cima e para a direita e para baixo e para a esquerda" },
					{ icon: "move-random", label: "Setas em forma de X" },
				],
				columns: 4,
			},
			{
				kind: "choice",
				title: "wiredfurni.params.rotatefurni",
				options: [
					"wiredfurni.params.rotatefurni.0",
					{ icon: "rotate-cw", key: "wiredfurni.params.rotatefurni.1" },
					{ icon: "rotate-ccw", key: "wiredfurni.params.rotatefurni.2" },
					"wiredfurni.params.rotatefurni.3",
				],
			},
			...FURNI_EFFECT.sections,
		],
	},

	wf_act_move_rotate_user: {
		kind: "EFEITO WIRED",
		sections: [
			{
				kind: "choice",
				title: "wiredfurni.params.moveuser",
				options: [{ key: "wiredfurni.params.movefurni.0", wide: true }, ...DIRECTIONS],
				columns: 4,
			},
			{
				kind: "choice",
				title: "wiredfurni.params.rotateuser",
				options: [
					{ key: "wiredfurni.params.rotatefurni.0", wide: true },
					...DIRECTIONS,
					{ icon: "rotate-cw", label: "Seta circular no sentido horário" },
					{ icon: "rotate-ccw", label: "Seta circular no sentido anti-horário" },
				],
				columns: 4,
			},
			...USER_EFFECT.sections,
		],
	},

	wf_act_move_to_dir: {
		kind: "EFEITO WIRED",
		sections: [
			{ kind: "choice", title: "wiredfurni.params.startdir", options: DIRECTIONS, columns: 4 },
			{
				kind: "choice",
				title: "wiredfurni.params.turn",
				options: [0, 1, 2, 3, 4, 5, 6].map((id) => `wiredfurni.params.turn.${id}`),
			},
			{
				kind: "checks",
				title: "wiredfurni.params.user_collide",
				options: ["wiredfurni.params.user_collide.0"],
				checked: ["wiredfurni.params.user_collide.0"],
			},
			...FURNI_EFFECT.sections,
		],
	},

	wf_act_rel_mov: {
		kind: "EFEITO WIRED",
		sections: [
			{
				kind: "slider",
				title: "wiredfurni.params.movement.horizontal.selection",
				value: "wiredfurni.params.movement.horizontal.distance",
				directions: [DIRECTIONS[2], DIRECTIONS[6]],
				max: 20,
			},
			{
				kind: "slider",
				title: "wiredfurni.params.movement.vertical.selection",
				value: "wiredfurni.params.movement.vertical.distance",
				directions: [DIRECTIONS[4], DIRECTIONS[0]],
				max: 20,
			},
			...FURNI_EFFECT.sections,
		],
	},

	wf_act_set_altitude: {
		kind: "EFEITO WIRED",
		sections: [
			OPERATOR,
			{ kind: "amount", title: "wiredfurni.params.setaltitude", min: 0, max: 80, initial: 0, step: 0.01 },
			...FURNI_EFFECT.sections,
		],
	},

	wf_act_adjust_clock: {
		kind: "EFEITO WIRED",
		sections: [
			OPERATOR,
			{ kind: "slider", value: "wiredfurni.params.clock_minutes", max: 99 },
			{ kind: "slider", value: "wiredfurni.params.clock_seconds", max: 59.5, step: 0.5 },
			...FURNI_EFFECT.sections,
		],
	},

	wf_act_match_to_sshot: {
		kind: "EFEITO WIRED",
		link: "wiredfurni.applysnapshot",
		sections: [
			{
				kind: "checks",
				title: "wiredfurni.params.conditions",
				options: ["state", "direction", "position", "altitude"].map((key) => `wiredfurni.params.condition.${key}`),
			},
			...FURNI_EFFECT.sections,
		],
	},

	wf_act_kick_user: {
		kind: "EFEITO WIRED",
		sections: [
			{ kind: "text", title: "wiredfurni.params.message", maxLength: 100 },
			...USER_EFFECT.sections,
		],
	},

	wf_act_log: {
		kind: "EFEITO WIRED",
		link: "wiredfurni.params.write_to_logs.view",
		sections: [
			{
				kind: "select",
				title: "wiredfurni.params.write_to_logs.log_level.title",
				// Sem chave nos textos oficiais, como as operações com bits.
				options: ["INFO", "WARN", "ERROR", "DEBUG"].map((text) => ({ id: text, text })),
			},
			{ kind: "text", title: "wiredfurni.params.write_to_logs.log_message.title", maxLength: 400 },
			{ kind: "delay" },
		],
	},

	wf_act_reset_timers: { kind: "EFEITO WIRED", width: 252, sections: [{ kind: "delay" }] },

	wf_act_open_ui: {
		kind: "WIRED EFEITO",
		sections: [
			{ kind: "checks", title: "wired.ui.replacement", options: ["wiredfurni.params.open_ui.option"] },
			{ kind: "delay" },
			{ ...PICKED_FURNI, title: "wiredfurni.params.sources.furni.title.wired_ui" },
			USERS,
		],
	},

	wf_act_close_ui: {
		kind: "WIRED EFEITO",
		sections: [
			{
				kind: "checks",
				title: "wired.ui.window_id",
				options: ["wiredfurni.params.close_ui.option"],
				folded: true,
			},
			{ kind: "delay" },
			{ ...PICKED_FURNI, title: "wiredfurni.params.sources.furni.title.wired_ui" },
			USERS,
		],
	},

	wf_act_give_currency: {
		kind: "WIRED EFEITO",
		sections: [
			...CHEST_REWARD,
			{
				kind: "select",
				title: "wiredfurni.params.earnings_category",
				options: numbered("earnings_category", [11, 13]),
				folded: true,
			},
			...CHEST_SOURCES,
		],
	},

	wf_act_give_furni: {
		kind: "WIRED EFEITO",
		sections: [
			...CHEST_REWARD,
			{
				kind: "choice",
				title: "wiredfurni.params.chest_iteration_type",
				options: [0, 1, 2].map((id) => `wiredfurni.params.chest_iteration_type.${id}`),
				folded: true,
				disabledWhen: { mode: [1] },
			},
			...CHEST_SOURCES,
		],
	},

	wf_act_init_transaction: {
		kind: "WIRED EFEITO",
		sections: [
			{
				id: "mode",
				kind: "choice",
				title: "wiredfurni.params.contract.mode",
				options: [0, 1, 2].map((id) => `wiredfurni.params.contract.mode.${id}`),
			},
			{
				kind: "reference",
				title: [
					{ text: "wiredfurni.params.contract.multiplier_selection", shownWhen: { mode: [0, 1] } },
					{ text: "wiredfurni.params.contract.multiplier_selection2", shownWhen: { mode: [2] } },
				],
				...REFERENCE_SOURCES,
				target: "context",
				value: 10,
				min: 1,
				max: 500,
				disabledWhen: { mode: [0] },
			},
			{
				kind: "checks",
				title: "wiredfurni.params.contract.timeout",
				options: [
					{
						key: "wiredfurni.params.contract.timeout.desc",
						number: { key: "wiredfurni.params.contract.timeout.selection", min: 30, max: 3600, initial: 300 },
					},
				],
			},
			{ kind: "delay" },
			CHESTS,
			{ ...CHESTS, title: "wiredfurni.params.sources.furni.title.contracts", initial: "furni.101" },
			USERS,
		],
	},

	wf_act_cancel_transaction: {
		kind: "WIRED EFEITO",
		sections: [
			{ kind: "info", text: "wiredfurni.params.cancel_transaction.usage_info", folded: false },
			{
				id: "mode",
				kind: "choice",
				title: "wiredfurni.params.cancel_transaction.match_criteria",
				options: [0, 1].map((id) => `wiredfurni.params.cancel_transaction.match_criteria.${id}`),
			},
			{ kind: "picks" },
			{ kind: "delay" },
			{ kind: "advanced", sections: [{ ...PICKED_FURNI, disabledWhen: { mode: [1] } }, USERS] },
		],
	},

	wf_act_show_message: {
		kind: "EFEITO WIRED",
		sections: [
			{ kind: "info", text: "wiredfurni.params.show_message.usage_info", folded: true },
			{
				kind: "text",
				title: "wiredfurni.params.message",
				maxLength: 400,
				multiline: { height: 39, editor: true },
			},
			{
				kind: "choice",
				title: "wiredfurni.params.show_message.visibility_selection.title",
				options: [0, 1].map((id) => `wiredfurni.params.show_message.visibility_selection.${id}`),
				folded: true,
			},
			{
				kind: "select",
				title: "wiredfurni.params.show_message.style_selection.title",
				options: numbered(
					"show_message.style_selection",
					[34, 200, 201, 202, 210, 211, 212, 220, 221, 222, 223, 224, 225, 226, 227, 228, 229, 250, 251, 252],
				),
				initial: 3,
				folded: true,
			},
			BUBBLE_WIDTH,
			...USER_EFFECT.sections,
		],
	},

	wf_act_give_var: {
		kind: "EFEITO WIRED",
		sections: [
			{
				id: "variable",
				kind: "variable",
				title: "wiredfurni.params.variables.variable_selection",
				targets: ["furni", "user", "context"],
				initial: "user",
				requires: "remove",
				checks: ["wiredfurni.params.variables.value_settings.override_existing"],
			},
			{
				kind: "reference",
				title: "wiredfurni.params.variables.value_settings.initial_value",
				...REFERENCE_SOURCES,
				target: "global",
				sameHolder: true,
				disabledWhen: { variable: ["", "flag"] },
			},
			{ kind: "delay" },
			{
				kind: "source",
				title: "wiredfurni.params.sources.merged.title.variables_destination",
				sources: { furni: FURNI_SOURCES, user: USER_SOURCES, context: ["context"] },
			},
		],
	},

	wf_act_click_conf: {
		kind: "EFEITO WIRED",
		sections: [
			{
				kind: "select",
				title: "wiredfurni.params.click_settings.user",
				options: numbered("click_settings.user", [0, 1, 2]),
			},
			{
				kind: "select",
				title: "wiredfurni.params.click_settings.furni",
				options: numbered("click_settings.furni", [0, 1]),
			},
			...USER_EFFECT.sections,
		],
	},

	wf_act_move_furni_as_group: {
		kind: "EFEITO WIRED",
		sections: [
			{ kind: "info", text: "wiredfurni.params.move_as_group.usage_info", folded: false },
			{
				kind: "numbers",
				title: "wiredfurni.params.place_furni.offsets",
				fields: ["x", "y"].map((axis) => ({
					key: `wiredfurni.params.place_furni.offsets.${axis}`,
					min: -64,
					max: 64,
					initial: 0,
				})),
			},
			{ kind: "delay" },
			{ ...CHESTS, title: "wiredfurni.params.sources.furni.title.mv.0" },
			{
				kind: "source",
				title: "wiredfurni.params.sources.merged.title.target_location",
				sources: { furni: FURNI_SOURCES, user: USER_SOURCES },
				target: "user",
			},
		],
	},

	wf_act_place_furni: {
		kind: "EFEITO WIRED",
		link: "wiredfurni.applysnapshot",
		width: 285,
		sections: [
			{ kind: "info", text: "wiredfurni.params.place_furni.usage_info", folded: false },
			{
				id: "location",
				kind: "choice",
				title: "wiredfurni.params.place_furni.target_location",
				options: [
					{
						key: "wiredfurni.params.place_furni.target_location.0",
						note: "wiredfurni.params.place_furni.target_location.0.info",
					},
					"wiredfurni.params.place_furni.target_location.1",
				],
				folded: false,
			},
			{
				id: "altitude",
				kind: "choice",
				title: "wiredfurni.params.place_furni.target_altitude",
				options: [0, 1, 2].map((id) => `wiredfurni.params.place_furni.target_altitude.${id}`),
				folded: false,
			},
			{
				kind: "checks",
				title: "wiredfurni.params.place_furni.offsets",
				options: [
					{ key: "wiredfurni.params.place_furni.offsets.x", number: { min: -64, max: 64, initial: 0 } },
					{ key: "wiredfurni.params.place_furni.offsets.y", number: { min: -64, max: 64, initial: 0 } },
					{ key: "wiredfurni.params.place_furni.offsets.altitude", number: { min: -8000, max: 8000, initial: 0 } },
				],
				folded: true,
			},
			{
				id: "spawn",
				kind: "group",
				title: "wiredfurni.params.place_furni.spawn_with_variable",
				check: "wiredfurni.params.place_furni.spawn_with_variable",
				sections: [
					{
						id: "variable",
						kind: "variable",
						title: "wiredfurni.params.variables.variable_selection",
						targets: ["furni"],
						initial: "furni",
						requires: "created",
						disabledWhen: { spawn: ["off"] },
					},
					{
						kind: "reference",
						title: "wiredfurni.params.place_furni.spawn_with_value",
						...REFERENCE_SOURCES,
						target: "context",
						disabledWhen: [{ spawn: ["off"] }, { variable: ["", "flag"] }],
					},
				],
				folded: true,
			},
			{ kind: "delay" },
			{
				kind: "advanced",
				sections: [
					{
						kind: "source",
						title: "wiredfurni.params.sources.furni.title.place_furni",
						sources: ["furni.0", "furni.100", "furni.101", "furni.110", "furni.200", "furni.201"],
						initial: "furni.110",
					},
					{
						kind: "source",
						title: "wiredfurni.params.sources.merged.title.custom_target",
						sources: { furni: FURNI_SOURCES, user: USER_SOURCES },
						target: "furni",
						disabledWhen: { location: [0], altitude: [0, 1] },
					},
				],
			},
		],
	},

	wf_act_remove_furni: {
		kind: "EFEITO WIRED",
		sections: [
			{ kind: "delay" },
			{ ...PICKED_FURNI, sources: ["furni.0", "furni.200", "furni.201"], initial: "furni.200" },
		],
	},

	wf_act_send_dataframe: {
		kind: "WIRED EFEITO",
		width: 333,
		sections: [
			{
				id: "rows",
				kind: "select",
				title: "wiredfurni.params.link.row_count",
				options: Array.from({ length: DATAFRAME_ROWS + 1 }, (_, rows) => ({ id: String(rows), text: String(rows) })),
			},
			...Array.from({ length: DATAFRAME_ROWS }, (_, index) => dataframeRow(index + 1)),
			{ kind: "delay" },
			{ kind: "advanced", sections: [{ ...CHESTS, title: LINK_TOWER }] },
		],
	},

	wf_act_send_message: {
		kind: "WIRED EFEITO",
		sections: [
			{
				id: "origin",
				kind: "choice",
				title: "wiredfurni.params.link.message_source",
				options: ["wiredfurni.params.link.from_trigger", "wiredfurni.params.link.custom_message"],
			},
			{
				kind: "text",
				title: "wiredfurni.params.message",
				maxLength: 1000,
				multiline: { height: 59, editor: true },
				disabledWhen: { origin: [0] },
			},
			{ kind: "delay" },
			{ kind: "advanced", sections: [{ ...PICKED_FURNI, title: LINK_TOWER }] },
		],
	},

	wf_act_set_highlight: {
		kind: "WIRED EFEITO",
		sections: [
			AUDIENCE,
			{
				id: "type",
				kind: "select",
				title: "wiredfurni.params.set_furni_highlight.type",
				options: numbered("set_furni_highlight.type", [0, 1, 3, 4, 5]),
				warning: {
					text: "wiredfurni.params.set_furni_highlight.normal_furni_warning",
					shownWhen: { type: ["3"], target: ["furni"] },
				},
			},
			{
				kind: "select",
				title: "wiredfurni.params.set_furni_highlight.strength",
				options: [
					{ id: "off", key: "wiredfurni.params.set_furni_highlight.off", level: { value: 0, from: 0 } },
					{
						id: "on",
						key: "wiredfurni.params.set_furni_highlight.on",
						level: { value: 100, from: 50 },
						shownWhen: { type: ["0", "1", "5"] },
					},
					// Clarear só liga ou desliga, e vale menos que os outros tipos.
					{
						id: "on-brighten",
						key: "wiredfurni.params.set_furni_highlight.on",
						level: { value: 76, from: 1 },
						shownWhen: { type: ["4"] },
					},
					// Tonalidade de cor tem quatro níveis.
					...[1, 2, 3, 4].map((level) => ({
						id: `level-${level}`,
						key: "wiredfurni.params.set_furni_highlight.level",
						params: { level },
						level: { value: level * 25, from: level * 25 - 12.5 },
						shownWhen: { type: ["3"] },
					})),
				],
				initial: 1,
			},
			{
				kind: "palette",
				title: "wiredfurni.params.set_furni_highlight.color",
				colors: [
					{ name: "Branco", hex: "#FFFFFF", shownWhen: { type: ["0", "1", "4", "5"] } },
					...HIGHLIGHT_COLORS.map(([name, hex]) => ({ name, hex })),
				],
				disabledWhen: { type: ["4"] },
			},
			{
				id: "animation",
				kind: "select",
				title: "wiredfurni.params.set_furni_highlight.animation",
				options: [
					{
						id: "0",
						key: "wiredfurni.params.set_furni_highlight.animation.0",
						shownWhen: { type: ["0", "1", "3", "5"] },
					},
					{ id: "1", key: "wiredfurni.params.set_furni_highlight.animation.1" },
				],
			},
			{
				kind: "select",
				title: "wiredfurni.params.set_furni_highlight.easing",
				options: numbered("set_furni_highlight.easing", [0, 1, 2, 3, 4]),
				initial: 4,
				disabledWhen: { animation: ["1"] },
			},
			...AUDIENCE_SOURCES,
		],
	},

	wf_act_set_visibility: {
		kind: "WIRED EFEITO",
		sections: [
			AUDIENCE,
			{
				kind: "choice",
				title: "wiredfurni.params.set_furni_transparency.visibility",
				options: [
					"wiredfurni.params.set_furni_transparency.visible",
					"wiredfurni.params.set_furni_transparency.invisible",
				],
				initial: 1,
			},
			{
				kind: "checks",
				title: "wiredfurni.params.set_furni_transparency.click_handling",
				options: ["wiredfurni.params.set_furni_transparency.allow_click_through"],
				spaced: true,
			},
			{
				kind: "select",
				title: "wiredfurni.params.set_furni_transparency.easing",
				options: numbered("set_furni_transparency.easing", [0, 1, 2, 3, 4]),
				initial: 4,
			},
			...AUDIENCE_SOURCES,
		],
	},

	wf_act_cine_control_camera: {
		kind: "WIRED EFEITO",
		sections: [
			{
				kind: "checks",
				title: cinematic("permissions"),
				options: [
					{ key: cinematic("allow_skip"), note: cinematic("allow_skip.info") },
					cinematic("allow_walking"),
					{
						key: cinematic("keep_room_speech_visible"),
						field: { kind: "checks", options: [cinematic("allow_chat")], clears: true },
					},
					cinematic("allow_zoom"),
					cinematic("allow_clicking_users"),
					cinematic("allow_clicking_furni"),
					cinematic("allow_furniture_interaction"),
				],
				checked: [cinematic("allow_skip")],
			},
			{
				kind: "numbers",
				title: cinematic("camera"),
				fields: [cameraZoom("initial_zoom"), cameraTime("zoom_duration")],
			},
			{ kind: "delay" },
			VIEWERS,
		],
	},

	wf_act_cine_stop_camera: {
		kind: "WIRED EFEITO",
		sections: [
			{
				kind: "numbers",
				title: cinematic("camera"),
				fields: [cameraTime("zoom_back_duration")],
				checks: [cinematic("stop_effects")],
			},
			{ kind: "delay" },
			VIEWERS,
		],
	},

	wf_act_cine_move_camera: {
		kind: "WIRED EFEITO",
		sections: [
			{
				kind: "select",
				title: cinematic("movement"),
				options: numbered("cinematic.easing", [1, 2, 3, 4]),
				fields: [cameraTime("duration", 100)],
			},
			{ kind: "delay" },
			CAMERA_SUBJECT,
			VIEWERS,
		],
	},

	wf_act_cine_follow_object: {
		kind: "WIRED EFEITO",
		sections: [{ kind: "delay" }, CAMERA_SUBJECT, VIEWERS],
	},

	wf_act_cine_zoom_camera: {
		kind: "WIRED EFEITO",
		sections: [
			{ kind: "numbers", title: cinematic("camera"), fields: [cameraTime("duration"), cameraZoom("zoom")] },
			{ kind: "delay" },
			VIEWERS,
		],
	},

	wf_act_cine_camera_fx: {
		kind: "WIRED EFEITO",
		sections: [
			{
				id: "effect",
				kind: "select",
				title: cinematic("fx.type"),
				options: numbered("cinematic.fx", FX),
				warning: { text: cinematic("fx.camera_control_warning"), shownWhen: { effect: FX_NEEDS_CONTROL } },
			},
			{
				kind: "choice",
				title: cinematic("fx.settings"),
				options: [
					{
						key: cinematic("duration"),
						field: { kind: "numbers", fields: [{ min: 1000, max: 60000, initial: 1000 }] },
						beside: true,
					},
					{
						key: cinematic("fx.duration.stay_active"),
						disabledWhen: { effect: FX.filter((id) => !FX_KEEPS_ACTIVE.includes(id)) },
					},
				],
			},
			{
				kind: "numbers",
				fields: [{ key: cinematic("fx.strength"), min: 0, max: 100, initial: 50 }],
				joined: true,
				shownWhen: { effect: FX.filter((id) => id !== FX_CLEAR) },
			},
			{ kind: "checks", options: [cinematic("fx.shake")], joined: true, shownWhen: { effect: [FX_SHOCK] } },
			{ kind: "delay" },
			VIEWERS,
		],
	},

	wf_act_cine_camera_shake: {
		kind: "WIRED EFEITO",
		sections: [
			{
				kind: "numbers",
				title: cinematic("shake"),
				fields: [
					{ key: cinematic("duration"), min: 0, max: 60000, initial: 1000 },
					{ key: cinematic("shake_strength"), min: 1, max: 20, initial: 8 },
				],
			},
			{ kind: "delay" },
			VIEWERS,
		],
	},

	wf_act_cine_darkness: {
		kind: "WIRED EFEITO",
		sections: [
			{ id: "action", kind: "select", title: darkness("action"), options: numbered("darkness.action", [0, 1]) },
			{
				kind: "group",
				title: darkness("light"),
				plain: true,
				fixed: true,
				sections: [darknessValue("amount", 90, 0, 100), darknessValue("radius", 6, 1, 25)],
			},
			{
				kind: "select",
				title: darkness("shape"),
				options: numbered("darkness.shape", [0, 1, 2, 3]),
				initial: 3,
				disabledWhen: { action: [1] },
			},
			{
				kind: "select",
				title: darkness("edge"),
				options: numbered("darkness.edge", [0, 1, 2]),
				initial: 2,
				disabledWhen: { action: [1] },
			},
			{ kind: "select", title: darkness("transition"), options: numbered("darkness.transition", [0, 1]) },
			{ kind: "delay" },
			VIEWERS,
			{
				kind: "source",
				title: darkness("target"),
				sources: { furni: FURNI_SOURCES, user: USER_SOURCES },
				initial: { furni: "furni.100" },
				target: "user",
				disabledWhen: { action: [1] },
			},
		],
	},

	wf_act_cine_speech: {
		kind: "WIRED EFEITO",
		width: 358,
		sections: [
			{ kind: "info", text: cinematic("speech.usage"), folded: true },
			{ kind: "text", title: "wiredfurni.params.message", maxLength: 400, multiline: { height: 57, editor: true } },
			{
				kind: "checks",
				title: cinematic("speech.lifetime"),
				options: [
					{ key: cinematic("speech.show_next"), number: { min: 0, max: 60000, initial: 1000, width: 73 } },
					{ key: cinematic("speech.timeout"), number: { min: 1000, max: 60000, initial: 3000, width: 73 } },
				],
				checked: [cinematic("speech.show_next")],
				spaced: true,
			},
			{
				kind: "checks",
				title: cinematic("speech.visual_settings"),
				options: [cinematic("speech.reveal")],
				checked: [cinematic("speech.reveal")],
			},
			{
				kind: "select",
				title: cinematic("speech.speaker_side"),
				options: numbered("cinematic.speech.speaker_side", [0, 1]),
				plain: true,
				joined: true,
			},
			{
				kind: "group",
				title: cinematic("speech.completion"),
				hint: cinematic("speech.completion.info"),
				plain: true,
				folded: true,
				sections: [
					{ kind: "variable", targets: ["user"], initial: "user", requires: "write" },
					{
						kind: "operation",
						sections: [
							{ id: "operation", kind: "select", title: "wiredfurni.params.variables.operation", ...OPERATIONS, initial: 1 },
							{
								kind: "reference",
								title: "wiredfurni.params.variables.reference_value",
								sources: VARIABLE_SOURCES,
								target: "user",
								value: 1,
								disabledWhen: NO_REFERENCE,
							},
						],
					},
					{
						kind: "checks",
						title: cinematic("speech.completion.when"),
						options: ["next", "timeout", "replaced", "wired", "speaker_left"].map((end) => cinematic(`speech.completion.${end}`)),
						checked: ["next", "timeout"].map((end) => cinematic(`speech.completion.${end}`)),
					},
				],
			},
			{ kind: "delay" },
			// Aqui, ao contrário do Fechar Fala Cinematográfica, vale também a segunda lista de mobis.
			{ ...SPEAKER, sources: { furni: FURNI_SOURCES, user: USER_SOURCES } },
			{ ...USERS, title: cinematic("viewers"), tall: true },
		],
	},

	wf_act_cine_close_speech: { kind: "WIRED EFEITO", sections: [{ kind: "delay" }, SPEAKER, VIEWERS] },

	wf_act_give_user_effect: {
		kind: "WIRED EFEITO",
		sections: [
			{ kind: "info", text: "wiredfurni.params.user_effect.usage_info" },
			USER_EFFECT_LIST,
			{ kind: "delay" },
			{ kind: "advanced", sections: [USER_EFFECT_FURNI, USERS] },
		],
	},

	wf_act_invite_group: {
		kind: "WIRED EFEITO",
		sections: [ownedGroups(), { kind: "delay" }, { kind: "advanced", sections: [USERS] }],
	},
	wf_act_remove_group: {
		kind: "WIRED EFEITO",
		sections: [
			ownedGroups(["wiredfurni.params.group.cancel_invitation"]),
			{ kind: "delay" },
			{ kind: "advanced", sections: [USERS] },
		],
	},

	wf_act_move_furni_towards: {
		kind: "WIRED EFEITO",
		sections: [
			{ kind: "info", text: "wiredfurni.params.move_towards.usage_info" },
			{
				kind: "numbers",
				title: "wiredfurni.params.move_towards.distance",
				fields: [{ key: "wiredfurni.params.move_towards.tiles", min: 1, max: 100, initial: 1 }],
				folded: true,
			},
			{ kind: "delay" },
			{ ...CHESTS, title: "wiredfurni.params.sources.furni.title.mv.0" },
			{
				kind: "source",
				title: "wiredfurni.params.sources.merged.title.target_location",
				sources: { furni: FURNI_SOURCES, user: USER_SOURCES },
				target: "user",
			},
		],
	},

	wf_act_set_speech_visibility: {
		kind: "WIRED EFEITO",
		sections: [
			{ kind: "info", text: "wiredfurni.params.speech_visibility.warning", warning: true },
			{ kind: "info", text: "wiredfurni.params.speech_visibility.usage_info" },
			{
				kind: "palette",
				title: "wiredfurni.params.speech_visibility.indicator_color",
				colors: SPEECH_COLORS.map(([name, hex]) => ({ name, hex })),
			},
			{ ...USERS, title: "wiredfurni.params.speech_visibility.audience" },
		],
	},

	wf_act_play_trax_sound: {
		kind: "WIRED EFEITO",
		sections: [
			{
				kind: "trax",
				source: "pack",
				sections: [
					{ kind: "reference", title: trax("sample"), sources: VARIABLE_SOURCES, target: "context", value: 1, min: 1, max: 9 },
				],
			},
			{
				id: "pack",
				kind: "choice",
				title: trax("pack_source"),
				options: [{ key: trax("configured"), note: trax("pack_required") }, trax("custom_pack")],
			},
			{ id: "audience", kind: "choice", title: trax("audience"), options: [trax("everyone"), trax("custom_audience")] },
			{ kind: "delay" },
			{
				kind: "advanced",
				sections: [
					{ ...CHESTS, title: trax("custom_pack"), disabledWhen: { pack: [0] } },
					{ ...USERS, title: trax("audience"), disabledWhen: { audience: [0] } },
				],
			},
		],
	},
	wf_act_user_walk_to_furni: {
		kind: "WIRED EFEITO",
		sections: [
			{ kind: "info", text: "wiredfurni.params.user_walk_to_furni.usage_info" },
			{ kind: "delay" },
			{ ...PICKED_FURNI, title: "wiredfurni.params.sources.furni.title.mv.1" },
			{ ...USERS, title: "wiredfurni.params.sources.furni.title.mv_user2" },
		],
	},
};
