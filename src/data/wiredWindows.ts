// Descreve o conteúdo de cada janela de Wired mostrada por <WiredWindow />.
//
// Os textos ficam em wired-texts.json, gerado a partir dos textos oficiais do
// jogo (`npm run update-wired-texts`). Aqui entram só as chaves deles, então a
// mesma descrição serve para qualquer idioma do Habbo.
//
// Cada categoria tem o próprio arquivo em wired-windows/.

import { CONDITIONS } from "./wired-windows/conditions";
import { CONTRACTS } from "./wired-windows/contracts";
import { EFFECTS } from "./wired-windows/effects";
import { EXTRAS } from "./wired-windows/extras";
import { INTERFACES } from "./wired-windows/interfaces";
import { SELECTORS } from "./wired-windows/selectors";
import { TRIGGERS } from "./wired-windows/triggers";
import { VARIABLES } from "./wired-windows/variables";
import type { WiredWindowDefinition } from "./wired-windows/types";

export * from "./wired-windows/types";
export { MAX_PICKED_FURNI, PICK_LISTS } from "./wired-windows/parts";
export { WIRED_VARIABLES } from "./wired-windows/room-variables";

/** Janela de cada Wired, pelo `classname`. */
export const WIRED_WINDOWS: Record<string, WiredWindowDefinition> = {
	...TRIGGERS,
	...EFFECTS,
	...CONDITIONS,
	...SELECTORS,
	...EXTRAS,
	...VARIABLES,
	...CONTRACTS,
	...INTERFACES,
};
