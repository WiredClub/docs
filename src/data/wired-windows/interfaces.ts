// Janelas das Interfaces Wired. Como as dos Contratos, elas continuam com o visual antigo do hotel.

import type { WiredSection, WiredWindowDefinition } from "./types";

const WINDOW_GROUP: WiredSection = {
	kind: "text",
	title: "wired.ui.window_id",
	hint: "wired.ui.window_id.description",
	maxLength: 64,
	identifier: true,
	folded: true,
};

export const INTERFACES: Record<string, WiredWindowDefinition> = {
	wf_ui_notification: {
		hotel: true,
		width: 400,
		kind: "Interface Wired de Notificação",
		sections: [{ kind: "editor", look: "notification" }, WINDOW_GROUP],
	},

	wf_ui_warning: {
		hotel: true,
		width: 400,
		kind: "Interface Wired de Aviso",
		sections: [{ kind: "editor", look: "warning", second: "optional" }, WINDOW_GROUP],
	},

	wf_ui_confirmation: {
		hotel: true,
		width: 400,
		kind: "Interface Wired de Confirmação",
		sections: [{ kind: "editor", look: "confirmation", second: "always" }, WINDOW_GROUP],
	},

	wf_ui_keyboard: {
		hotel: true,
		width: 460,
		kind: "Interface Wired de Teclado",
		sections: [{ kind: "keyboard" }, WINDOW_GROUP],
	},

	wf_ui_cutscene_options: {
		hotel: true,
		width: 580,
		kind: "Interface WIRED de escolhas de cena",
		sections: [{ kind: "scene" }],
	},
};
