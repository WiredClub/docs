// Janelas dos Ativadores.

import { ANY_TEAM, PICKED_FURNI } from "./parts";
import type { SourceSection, WiredSection, WiredWindowDefinition } from "./types";

/** Mobis que acionam um Ativador: os escolhidos ou os do seletor. */
const TRIGGER_FURNI: SourceSection = { ...PICKED_FURNI, sources: ["furni.100", "furni.200"] };
/** A parte de escolher mobis, igual em quase todos os Ativadores. */
const TRIGGER_PICKS: WiredSection[] = [{ kind: "picks" }, { kind: "advanced", sections: [TRIGGER_FURNI] }];
const FURNI_TRIGGER: WiredWindowDefinition = { kind: "ATIVADOR WIRED", sections: TRIGGER_PICKS };
/** Janela sem nada para configurar. */
const PLAIN_TRIGGER: WiredWindowDefinition = { kind: "ATIVADOR WIRED", sections: [] };

const BLOCK_AVATAR_MENU = "wiredfurni.params.click_user.block_menu_open";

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
};
