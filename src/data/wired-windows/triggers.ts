// Janelas dos Ativadores.

import { ANY_TEAM, BOT_NAME, BOTS, GROUP, LINK_TOWER, PICKED_FURNI, USER_ACTION } from "./parts";
import type { SourceSection, WiredSection, WiredWindowDefinition } from "./types";

/** Mobis que acionam um Ativador: os escolhidos ou os do seletor. */
const TRIGGER_FURNI: SourceSection = { ...PICKED_FURNI, sources: ["furni.100", "furni.200"] };
/** A parte de escolher mobis, igual em quase todos os Ativadores. */
const TRIGGER_PICKS: WiredSection[] = [{ kind: "picks" }, { kind: "advanced", sections: [TRIGGER_FURNI] }];
const FURNI_TRIGGER: WiredWindowDefinition = { kind: "ATIVADOR WIRED", sections: TRIGGER_PICKS };
/** Janela sem nada para configurar. */
const PLAIN_TRIGGER: WiredWindowDefinition = { kind: "ATIVADOR WIRED", sections: [] };

/** Mobis que acionam o Ativador, sem a seção de escolher mobis acima deles. */
const triggerFurni = (title: string): SourceSection => ({ ...TRIGGER_FURNI, title });
const TRIGGER_BOT_NAME: WiredSection = { ...BOT_NAME, tooltip: "wiredfurni.tooltip.botname" };
const TRIGGER_BOTS: SourceSection = { ...BOTS, sources: ["users.100", "users.200"] };

const DATAFRAME_ROWS = 12;
/** Linha do Receber Dataframe da Rede. Ela aparece quando o Número de linhas chega até ela. */
const captureRow = (row: number): WiredSection => ({
	kind: "capture",
	number: row,
	shownWhen: { rows: Array.from({ length: DATAFRAME_ROWS - row + 1 }, (_, index) => String(row + index)) },
	sections: [
		{
			id: `destination${row}`,
			kind: "select",
			title: "wiredfurni.params.link.destination",
			options: ["placeholder", "variable"].map((id) => ({ id, key: `wiredfurni.params.link.destination.${id}` })),
		},
	],
});

const BLOCK_AVATAR_MENU = "wiredfurni.params.click_user.block_menu_open";
const HIDE_MESSAGE = "wiredfurni.params.chat.hide";
const INTERFACES = "wiredfurni.params.sources.furni.title.wired_ui";

export const TRIGGERS: Record<string, WiredWindowDefinition> = {
	wf_trg_click_furni: FURNI_TRIGGER,
	wf_trg_click_tile: FURNI_TRIGGER,
	wf_trg_state_changed: FURNI_TRIGGER,
	wf_trg_walks_off_furni: FURNI_TRIGGER,
	wf_trg_collision: PLAIN_TRIGGER,
	wf_trg_enter_room: PLAIN_TRIGGER,
	wf_trg_leave_room: PLAIN_TRIGGER,
	wf_trg_game_starts: PLAIN_TRIGGER,
	wf_trg_game_ends: PLAIN_TRIGGER,

	wf_trg_recv_signal: {
		kind: "ATIVADOR WIRED",
		sections: [
			{ kind: "picks" },
			{
				kind: "advanced",
				sections: [{ ...TRIGGER_FURNI, sources: ["furni.100", "furni.200", "furni.201"] }],
			},
		],
	},

	wf_trg_walks_on_furni: {
		kind: "ATIVADOR WIRED",
		sections: [
			{
				kind: "checks",
				title: "wiredfurni.params.select_options",
				options: ["wiredfurni.params.walk_on.each_step"],
			},
			...TRIGGER_PICKS,
		],
	},

	wf_trg_bot_reached_avtr: {
		kind: "ATIVADOR WIRED",
		sections: [TRIGGER_BOT_NAME, { kind: "advanced", sections: [TRIGGER_BOTS] }],
	},

	wf_trg_bot_reached_stf: {
		kind: "ATIVADOR WIRED",
		sections: [
			TRIGGER_BOT_NAME,
			{ kind: "picks" },
			{ kind: "advanced", sections: [TRIGGER_FURNI, TRIGGER_BOTS] },
		],
	},

	wf_trg_user_performs_action: { kind: "ATIVADOR WIRED", sections: USER_ACTION },

	wf_trg_says_something: {
		kind: "ATIVADOR WIRED",
		sections: [
			{ kind: "info", text: "wiredfurni.params.says_keyword.usage_info", folded: true },
			{
				kind: "text",
				title: "wiredfurni.params.whatissaid",
				tooltip: "wiredfurni.tooltip.chatinput",
				maxLength: 1000,
				// Concordar com todo o texto.
				disabledWhen: { match: [2] },
			},
			{
				id: "match",
				kind: "choice",
				title: "wiredfurni.params.chattriggertype",
				options: ["chatcontains", "exactmatch", "allmatch"].map((key) => `wiredfurni.params.${key}`),
			},
			{
				kind: "checks",
				title: "wiredfurni.params.select_options",
				options: [HIDE_MESSAGE, "wiredfurni.params.chat.onlyowner"],
				checked: [HIDE_MESSAGE],
			},
		],
	},

	wf_trg_click_context_menu: {
		kind: "WIRED ATIVADOR",
		targets: { options: ["furni", "user"], initial: "user" },
		sections: [
			{
				kind: "select",
				title: "wiredfurni.context_menu.id",
				options: [{ id: "", key: "wiredfurni.context_menu.unconfigured" }],
			},
		],
	},

	wf_trg_click_user: {
		kind: "ATIVADOR WIRED",
		sections: [
			{
				kind: "checks",
				title: "wiredfurni.params.click_user.settings",
				options: [BLOCK_AVATAR_MENU, "wiredfurni.params.click_user.do_not_rotate"],
				checked: [BLOCK_AVATAR_MENU],
			},
		],
	},

	wf_trg_clock_counter: {
		kind: "ATIVADOR WIRED",
		sections: [
			{ kind: "slider", value: "wiredfurni.params.clock_minutes_elapsed", max: 99 },
			{ kind: "slider", value: "wiredfurni.params.clock_seconds_elapsed", max: 59.5, step: 0.5 },
			...TRIGGER_PICKS,
		],
	},

	wf_trg_at_given_time: {
		kind: "ATIVADOR WIRED",
		sections: [{ kind: "amount", title: "wiredfurni.params.settime2", min: 0.5, max: 600, initial: 0.5, step: 0.5 }],
	},

	wf_trg_periodically: {
		kind: "ATIVADOR WIRED",
		sections: [{ kind: "amount", title: "wiredfurni.params.settime3", min: 0.5, max: 60, initial: 0.5, step: 0.5 }],
	},

	wf_trg_period_long: {
		kind: "ATIVADOR WIRED",
		sections: [{ kind: "amount", title: "wiredfurni.params.settime3", min: 5, max: 600, initial: 50, step: 5 }],
	},

	wf_trg_period_short: {
		kind: "ATIVADOR WIRED",
		sections: [
			{ kind: "slider", value: "wiredfurni.params.setshorttime", min: 50, max: 500, initial: 200, step: 50 },
		],
	},

	wf_trg_score_achieved: {
		kind: "ATIVADOR WIRED",
		sections: [
			ANY_TEAM,
			{ kind: "amount", title: "wiredfurni.params.setscore2", min: 1, max: 1000, initial: 100 },
		],
	},

	wf_trg_stuff_state: {
		kind: "ATIVADOR WIRED",
		link: "wiredfurni.applysnapshot",
		sections: [
			{
				kind: "choice",
				title: "wiredfurni.params.select_options",
				options: ["wiredfurni.params.state_trigger.1", "wiredfurni.params.state_trigger.0"],
			},
			...TRIGGER_PICKS,
		],
	},

	wf_trg_var_changed: {
		kind: "ATIVADOR WIRED",
		sections: [
			{
				id: "mode",
				kind: "choice",
				title: "wiredfurni.params.variables.trigger_mode",
				options: [0, 1].map((id) => `wiredfurni.params.variables.trigger_mode.${id}`),
			},
			{
				kind: "variable",
				title: "wiredfurni.params.variables.variable_selection",
				targets: ["furni", "user", "global"],
				initial: "user",
				requires: "created",
				// Caixas de variável escolhidas.
				disabledWhen: { mode: [1] },
			},
			{
				kind: "checks",
				title: "wiredfurni.params.variables.trigger_options",
				options: [
					"wiredfurni.params.variables.trigger_options.0",
					{
						key: "wiredfurni.params.variables.trigger_options.1",
						field: {
							kind: "checks",
							options: [0, 1, 2].map((id) => `wiredfurni.params.variables.trigger_options.1.${id}`),
							checked: true,
						},
					},
					"wiredfurni.params.variables.trigger_options.2",
				],
				// Tudo vem marcado, menos Apagada.
				checked: [0, 1].map((id) => `wiredfurni.params.variables.trigger_options.${id}`),
				folded: true,
			},
			{
				kind: "checks",
				title: "wiredfurni.params.variables.trigger_origin",
				options: [
					"wiredfurni.params.variables.trigger_origin.0",
					"wiredfurni.params.variables.trigger_origin.1",
					...[2, 3].map((id) => ({
						key: `wiredfurni.params.variables.trigger_origin.${id}`,
						note: `wiredfurni.params.variables.trigger_origin.${id}.info`,
					})),
				],
				checked: [0, 1, 2, 3].map((id) => `wiredfurni.params.variables.trigger_origin.${id}`),
				folded: true,
			},
			{ kind: "picks" },
		],
	},

	wf_trg_receive_message: {
		kind: "WIRED ATIVADOR",
		sections: [
			{ kind: "info", text: "wiredfurni.params.link.receive_message_info", fixed: true },
			triggerFurni(LINK_TOWER),
		],
	},

	wf_trg_receive_dataframe: {
		kind: "WIRED ATIVADOR",
		width: 333,
		sections: [
			{
				id: "rows",
				kind: "select",
				title: "wiredfurni.params.link.row_count",
				options: Array.from({ length: DATAFRAME_ROWS + 1 }, (_, rows) => ({ id: String(rows), text: String(rows) })),
			},
			...Array.from({ length: DATAFRAME_ROWS }, (_, index) => captureRow(index + 1)),
			{ kind: "advanced", sections: [triggerFurni(LINK_TOWER)] },
		],
	},

	wf_trg_ui_closed: { kind: "WIRED ATIVADOR", sections: [triggerFurni(INTERFACES)] },

	wf_trg_ui_input: {
		kind: "WIRED ATIVADOR",
		width: 286,
		sections: [
			{
				kind: "inputs",
				inputs: [
					...["close", "primary", "secondary"].map((name) => `confirmation.${name}`),
					...["key_left", "key_right", "key_up", "key_down", "key_space"].map((name) => `keyboard.${name}`),
					...["close", "primary"].map((name) => `notification.${name}`),
					...["close", "primary"].map((name) => `warning.${name}`),
				],
			},
			triggerFurni(INTERFACES),
		],
	},

	wf_trg_room_initializes: {
		kind: "WIRED ATIVADOR",
		width: 357,
		sections: [{ kind: "info", text: "wiredfurni.params.room_initialized.usage_info" }],
	},

	wf_trg_transaction_complete: {
		kind: "WIRED ATIVADOR",
		sections: [{ kind: "info", text: "wiredfurni.params.transaction_complete.usage_info" }, ...TRIGGER_PICKS],
	},

	wf_trg_transaction_fail: {
		kind: "WIRED ATIVADOR",
		sections: [
			{
				kind: "info",
				text: "wiredfurni.params.transaction_failed.usage_info",
				link: "wiredfurni.view_in_menu",
			},
			...TRIGGER_PICKS,
		],
	},

	wf_trg_cine_skip_camera: { kind: "WIRED ATIVADOR", sections: [] },

	wf_trg_group_membership: {
		kind: "WIRED ATIVADOR",
		sections: [
			GROUP,
			{
				kind: "choice",
				title: "wiredfurni.params.group_membership_change",
				options: ["wiredfurni.params.group_membership_change.join", "wiredfurni.params.group_membership_change.leave"],
			},
		],
	},
};
