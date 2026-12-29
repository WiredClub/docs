// Janelas dos Contratos. Elas continuam com o visual antigo do hotel.

import type { ExampleFurni, WiredSection, WiredWindowDefinition } from "./types";
import { numbered } from "./parts";

const text = (key: string) => `wiredcontracts.${key}`;

/** Exemplos para a tabela de mobis, em ordem alfabética. No jogo, ela lista todos. */
const FURNI: ExampleFurni[] = [
	{ name: "Barra de Ouro", classname: "CF_50_goldbar", revision: 45508 },
	{ name: "Cama de Casal", classname: "bed_polyfon", revision: 48082 },
	{ name: "Elefante Dourado", classname: "rare_elephant_statue", revision: 59424 },
	{ name: "Foto", classname: "photo", revision: 45508, wall: true, untradeable: true },
	{ name: "Geladeira Pura", classname: "fridge", revision: 48082 },
	{ name: "Holo-Dado", classname: "edice", revision: 48478 },
	{ name: "Janela Simples", classname: "window_basic", revision: 49021, wall: true },
	{ name: "Lâmpada do Dragão de Fogo", classname: "rare_dragonlamp*0", revision: 74723 },
	{ name: "Pato de Borracha", classname: "duck", revision: 68441 },
	{ name: "Trono", classname: "throne", revision: 45512 },
];

/** O que as três janelas têm em comum. O botão + abre a janela de um elemento. */
const CONTRACT = {
	hotel: true,
	width: 262,
	element: [
		{ kind: "choice", id: "element", title: text("element.type"), options: [text("element.type.0"), text("element.type.1")] },
		{ kind: "numbers", title: text("element.amount"), fields: [{ min: 1, max: 100000, initial: 1, width: 90 }] },
		{ kind: "furni", title: text("element.itemtype.selection"), furni: FURNI, disabledWhen: { element: [0] } },
	],
} satisfies Partial<WiredWindowDefinition>;

const PAYMENT: WiredSection = {
	kind: "rules",
	title: text("payment_requirements"),
	rule: text("payment_rule"),
	several: true,
};
const REWARD: WiredSection = {
	kind: "rules",
	id: "reward",
	title: text("reward_requirements"),
	rule: text("reward_rule"),
};

export const CONTRACTS: Record<string, WiredWindowDefinition> = {
	wf_contract_payment: {
		...CONTRACT,
		kind: "Contrato de Pagamento",
		sections: [
			{
				kind: "choice",
				id: "mode",
				title: text("payment_contract.mode"),
				options: [text("payment_contract.mode.0"), text("payment_contract.mode.1")],
			},
			{ kind: "text", title: text("payment_contract.receive_text"), maxLength: 60 },
			{ ...PAYMENT, disabledWhen: { mode: [0] } },
			{
				kind: "select",
				title: text("payment_contract.layout_type"),
				options: [0, 1].map((id) => ({ id: String(id), key: text(`payment_contract.layout_type.${id}`) })),
				folded: true,
			},
		],
	},

	wf_contract_reward: {
		...CONTRACT,
		kind: "Contrato de Recompensa",
		sections: [
			REWARD,
			{
				kind: "text",
				title: text("reward_contract.reward_popup"),
				placeholder: text("reward_contract.reward_popup.text.tooltip"),
				maxLength: 200,
				multiline: { height: 52 },
				checks: [text("reward_contract.reward_popup.show_by_default")],
				checked: true,
			},
			{
				kind: "select",
				title: text("reward_contract.earnings_category"),
				options: numbered("earnings_category", [11, 13]),
				folded: true,
				disabledWhen: { reward: ["off"] },
			},
		],
	},

	wf_contract_trade: {
		...CONTRACT,
		kind: "Contrato de Negociação",
		sections: [PAYMENT, REWARD],
	},
};
