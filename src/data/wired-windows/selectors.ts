// Janelas dos Seletores.

import { ANY_TEAM, GROUP, USER_TYPE } from "./parts";
import type { WiredSection, WiredWindowDefinition } from "./types";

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

export const SELECTORS: Record<string, WiredWindowDefinition> = {
	wf_slc_furni_signal: selector(),
	wf_slc_users_signal: selector(),
	wf_slc_furni_picks: selector([], [{ kind: "picks" }]),
	wf_slc_users_bytype: selector([USER_TYPE]),
	wf_slc_users_team: selector([ANY_TEAM]),
	wf_slc_users_group: selector([GROUP]),
};
