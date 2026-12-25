// Descreve o conteúdo de cada janela de Wired mostrada por <WiredWindow />.
//
// Os textos ficam em wired-texts.json, gerado a partir dos textos oficiais do
// jogo (`npm run update-wired-texts`). Aqui entram só as chaves deles, então a
// mesma descrição serve para qualquer idioma do Habbo.

export type VariableTarget = "furni" | "user" | "global" | "context";

/** Chave de `wiredfurni.params.sources.*`, como `furni.0` ou `users.200`. */
export type SourceKey = string;

/**
 * O que está escolhido em outras seções, pelo `id` delas: a posição de uma escolha
 * única, o `id` da opção de uma lista, `on` ou `off` de uma caixa, o tipo de uma fonte
 * ou, para uma variável, `value` (tem valor), `flag` (não tem) ou vazio (nenhuma).
 * Todas as seções citadas precisam valer. Em uma lista de condições, basta uma.
 */
export type Condition = Record<string, (string | number)[]>;
export type When = Condition | Condition[];

/** O que qualquer seção pode ter. */
interface SectionBase {
	/** Nome da seção nas condições das outras. */
	id?: string;
	shownWhen?: When;
	disabledWhen?: When;
	/** A seção tem a seta que abre e recolhe. Com `true`, ela vem recolhida. */
	folded?: boolean;
}

/** Opção com texto oficial (`key`) ou com um texto que o jogo não traduz (`text`). */
export type WiredOption = {
	id: string;
	shownWhen?: When;
	/**
	 * Quanto a opção vale e a partir de quanto ela é escolhida. O jogo usa isso quando
	 * a opção marcada deixa de existir na lista. Sem ele, vale a primeira que aparece.
	 */
	level?: { value: number; from: number };
} & ({ key: string; params?: Record<string, string | number> } | { text: string });

/**
 * `value`: a variável tem valor. `text`: o valor tem um texto associado.
 * `write`: o valor pode ser alterado. `remove`: a variável pode ser dada e removida.
 * `created`: criada pelo usuário.
 */
export type VariableAccess = "value" | "text" | "write" | "remove" | "created";

interface Sources {
	/** Uma lista fixa de fontes ou uma lista para cada tipo de variável. */
	sources: SourceKey[] | Partial<Record<VariableTarget, SourceKey[]>>;
	/** Fonte que vem escolhida, em cada tipo. Sem ela, vale a primeira da lista. */
	initial?: SourceKey | Partial<Record<VariableTarget, SourceKey>>;
}

export interface SourceSection extends SectionBase, Sources {
	kind: "source";
	title: string;
	/** Tipo que vem escolhido, nas seções com os próprios botões de mobi e usuário. */
	target?: VariableTarget;
}

/** Número que também pode vir de uma variável, escolhida no painel ao lado do campo. */
export interface ReferenceSection extends SectionBase, Sources {
	kind: "reference";
	/** Um título fixo ou um para cada situação. */
	title: string | { text: string; shownWhen: When }[];
	/** Tipo de variável que vem escolhido no painel. */
	target: VariableTarget;
	value?: number;
	min?: number;
	max?: number;
	/** O painel tem a caixa "Usar o mesmo mobi ou usuário da variável de destino". */
	sameHolder?: true;
	/** Quando vale, o campo pede uma variável com texto e pode ficar vazio. */
	textWhen?: When;
}

export interface NumberField {
	min: number;
	max: number;
	initial: number;
	/** Texto antes do campo. */
	key?: string;
}

/** Caixa de marcar. O campo de `number` só vale com ela marcada. */
export type CheckOption = string | { key: string; number: NumberField };

/** Opção de escolha única: um texto oficial, um desenho (`icon`) ou os dois. */
export type ChoiceOption =
	| string
	/** `note` é a explicação que o jogo mostra abaixo da opção. */
	| { key: string; icon?: string; label?: undefined; note?: string }
	/** Desenho sem texto. `label` descreve o desenho para leitores de tela. */
	| { icon: string; key?: undefined; label: string };

export interface ChoiceGroup {
	options: ChoiceOption[];
	/** Posição da opção que vem marcada. */
	initial?: number;
	/** Com quatro colunas, as opções em texto ocupam a linha toda. */
	columns?: 2 | 4;
}

export type WiredSection = SectionBase & (
	| {
			kind: "variable";
			title: string;
			targets: VariableTarget[];
			initial: VariableTarget;
			/** O que a variável precisa ter. As que não têm aparecem apagadas. */
			requires?: VariableAccess;
			/** Caixas de marcar logo abaixo do campo, na mesma seção. */
			checks?: string[];
	  }
	| {
			kind: "select";
			title: string;
			options: WiredOption[];
			/** Posição da opção que vem escolhida. */
			initial?: number;
			/** Opções que só aparecem depois de "... mostrar avançado". */
			advanced?: WiredOption[];
			/** Aviso abaixo da lista. */
			warning?: { text: string; shownWhen: When };
			/** Janela que o jogo abre na primeira vez que uma opção é escolhida. */
			notice?: { option: string; title: string; body: string };
			/** Caixas de marcar logo abaixo da lista, na mesma seção. */
			checks?: string[];
			/** Botão que copia algo do avatar. */
			copy?: string;
	  }
	/** Escolha única. */
	| ({ kind: "choice"; title: string } & ChoiceGroup)
	/** Número com campo e barra deslizante. `step` é quanto cada passo da barra vale. */
	| { kind: "amount"; title: string; min: number; max: number; initial: number; step?: number }
	/** Barra deslizante sem campo, a partir de 0. */
	| {
			kind: "slider";
			title?: string;
			/** Texto que mostra o número escolhido, como "%minutes% minutos". */
			value: string;
			directions?: ChoiceOption[];
			max: number;
			step?: number;
	  }
	/** Campos de número, um por linha. */
	| { kind: "numbers"; title: string; fields: NumberField[] }
	/** Cores para escolher, na ordem do jogo. */
	| { kind: "palette"; title: string; colors: { name: string; hex: string; shownWhen?: When }[] }
	/** "Informações de uso". */
	| { kind: "info"; text: string }
	/** Campo de texto. */
	| {
			kind: "text";
			title: string;
			tooltip?: string;
			placeholder?: string;
			maxLength: number;
			/** Campo com várias linhas. `editor` é o botão que abre o editor de mensagens. */
			multiline?: { height: number; editor?: true };
			/** Caixa que mostra o campo quando está marcada. */
			reveal?: string;
			/** Escolha única e caixas de marcar logo abaixo do campo, na mesma seção. */
			choice?: ChoiceGroup;
			checks?: string[];
			/** As caixas abaixo do campo vêm marcadas. */
			checked?: true;
	  }
	/** Prévia do visual do avatar, com o botão que copia. */
	| { kind: "avatar"; title: string; copy: string }
	| {
			kind: "checks";
			title: string;
			options: CheckOption[];
			/** Caixas que vêm marcadas. */
			checked?: string[];
			/** O jogo deixa um espaço a mais abaixo da caixa. */
			spaced?: true;
			/** Aviso que o jogo mostra ao marcar uma das caixas. */
			confirm?: { title: string; body: string };
	  }
	/** "Selecionar Mobi [0/20]", com a instrução de como escolher. */
	| { kind: "picks" }
	| { kind: "delay" }
	/** Fontes escondidas atrás de "Mostrar configurações avançadas". */
	| { kind: "advanced"; sections: SourceSection[] }
	/** Caixa de marcar com outras seções dentro. */
	| { kind: "group"; title: string; check: string; sections: WiredSection[] }
	/** Linha de um dataframe: a chave, o tipo do valor e o valor. */
	| { kind: "row"; number: number; sections: [SelectSection, ReferenceSection] }
	| ReferenceSection
	| SourceSection
);
type SelectSection = Extract<WiredSection, { kind: "select" }>;

/** Dados de um tipo de seção, como `SectionOf<"choice">`. */
export type SectionOf<K extends WiredSection["kind"]> = Extract<WiredSection, { kind: K }>;

export interface WiredWindowDefinition {
	/** Primeira linha do título da janela, como aparece no jogo. */
	kind: string;
	/** Link que algumas janelas mostram abaixo do nome do Wired. */
	link?: string;
	/** Largura em px, nas janelas que o jogo mostra mais largas. */
	width?: number;
	sections: WiredSection[];
}

/** Fontes em que o jogador escolhe mobis no quarto e a lista que cada uma usa. */
export const PICK_LISTS: Record<SourceKey, 1 | 2> = { "furni.100": 1, "furni.110": 1, "furni.101": 2 };
export const MAX_PICKED_FURNI = 20;

const FURNI_SOURCES = ["furni.0", "furni.100", "furni.101", "furni.200", "furni.201"];
const USER_SOURCES = ["users.0", "users.200", "users.201"];
const VARIABLE_SOURCES = {
	furni: FURNI_SOURCES,
	user: USER_SOURCES,
	global: ["global"],
	context: ["context"],
};
/** Fontes do painel que escolhe uma variável no lugar de um número. */
const REFERENCE_SOURCES = {
	sources: VARIABLE_SOURCES,
	initial: { furni: "furni.200", user: "users.200" },
};

/** Fontes das janelas com uma lista só de mobis escolhidos. */
const SINGLE_PICK_SOURCES = ["furni.0", "furni.100", "furni.200", "furni.201"];
const PICKED_FURNI: SourceSection = {
	kind: "source",
	title: "wiredfurni.params.sources.furni.title",
	sources: SINGLE_PICK_SOURCES,
	initial: "furni.100",
};
const USERS: SourceSection = {
	kind: "source",
	title: "wiredfurni.params.sources.users.title",
	sources: USER_SOURCES,
};

/** Baús, com o botão de escolher mobis ao lado do título. */
const CHESTS: SourceSection = {
	kind: "source",
	title: "wiredfurni.params.sources.furni.title.chests",
	sources: FURNI_SOURCES,
	initial: "furni.100",
};
const LINK_TOWER = "wiredfurni.params.link.endpoints";

const BOTS: SourceSection = {
	kind: "source",
	title: "wiredfurni.params.sources.users.title.bots",
	sources: ["users.0", "users.100", "users.200", "users.201"],
	initial: "users.100",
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

/** Opções numeradas de uma lista, como `wiredfurni.params.click_settings.user.0`. */
const numbered = (key: string, ids: number[]): WiredOption[] =>
	ids.map((id) => ({ id: String(id), key: `wiredfurni.params.${key}.${id}` }));

const BUBBLE_WIDTH: WiredSection = {
	kind: "select",
	title: "wiredfurni.params.show_message.bubble_width.title",
	options: numbered("show_message.bubble_width", [-1, 0, 1, 2]),
	folded: true,
};

const BOT_NAME: SectionOf<"text"> = {
	kind: "text",
	title: "wiredfurni.params.bot.name",
	tooltip: "wiredfurni.tooltip.bot.name",
	maxLength: 32,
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

/** As oito direções, na ordem do jogo. */
const DIRECTIONS: ChoiceOption[] = [
	"Seta para cima e para a direita",
	"Seta para a direita",
	"Seta para baixo e para a direita",
	"Seta para baixo",
	"Seta para baixo e para a esquerda",
	"Seta para a esquerda",
	"Seta para cima e para a esquerda",
	"Seta para cima",
].map((label, index) => ({ icon: `move-${index}`, label }));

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
				id: "operation",
				kind: "select",
				title: "wiredfurni.params.variables.operation",
				options: [0, 1, 2, 3, 4, 5, 6].map(operation),
				advanced: [
					...[40, 41, 50, 60, 100, 101, 102, 103, 104, 105, 110].map(operation),
					...BIT_OPERATIONS,
				],
			},
			{
				kind: "reference",
				title: "wiredfurni.params.variables.reference_value",
				...REFERENCE_SOURCES,
				target: "global",
				sameHolder: true,
				// Valor absoluto, Bitwise NOT e Bit count.
				disabledWhen: { operation: ["60", "103", "110"] },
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
				options: [0, 2, 5, 7, 8, 9, 10, 27, 1126, 1127, 1128].map((id) => ({
					id: String(id),
					key: `handitem${id}`,
				})),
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
					"wiredfurni.params.movefurni.0",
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
				options: ["wiredfurni.params.movefurni.0", ...DIRECTIONS],
				columns: 4,
			},
			{
				kind: "choice",
				title: "wiredfurni.params.rotateuser",
				options: [
					"wiredfurni.params.rotatefurni.0",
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

const created = variable("created", "value", "write", "remove");
const readOnly = variable("value");
const writable = variable("value", "write");
/** Sem valor: a variável só existe ou não. */
const flag = variable();
const removableFlag = variable("remove");
/** O valor tem um texto associado. */
const labelled = variable("value", "text");
const writableLabelled = variable("value", "text", "write");

export const WIRED_VARIABLES: Record<VariableTarget, WiredVariable[]> = {
	furni: [
		created("wired_club"),
		readOnly("~area_hide", [
			removableFlag("hiding_wallitems"),
			removableFlag("inverted"),
			removableFlag("is_invisible_furni"),
			writable("length"),
			writable("root_x"),
			writable("root_y"),
			writable("width"),
		]),
		readOnly("~chest", [
			"available_amount",
			"capacity",
			flag("is_auto_lock"),
			flag("is_donatable"),
			flag("is_open"),
			flag("locked"),
		]),
		readOnly("~clock", [flag("is_game_aware"), writable("pulse_count"), labelled("state")]),
		readOnly("~walk_helper", [removableFlag("is_multi_walk")]),
		readOnly("@id"),
		readOnly("@class_id"),
		readOnly("@height"),
		writable("@state"),
		writable("@position", ["x", "y"]),
		writable("@rotation"),
		writable("@altitude"),
		flag("@is_invisible"),
		writableLabelled("@occupation"),
		labelled("@type"),
		flag("@is_stackable"),
		flag("@can_stand_on"),
		flag("@can_sit_on"),
		flag("@can_lay_on"),
		readOnly("@dimensions", ["x", "y"]),
		readOnly("@owner_id"),
		writable("@wallitem_offset"),
		readOnly("@projectile", [
			readOnly("animation", [
				"tiles_travelled",
				"user_collisions",
				"furni_collisions",
				readOnly("position", ["x", "y", "altitude"]),
				flag("is_travelling"),
			]),
		]),
	],
	user: [
		created("wired_club"),
		readOnly("@index"),
		labelled("@type"),
		labelled("@gender"),
		readOnly("@level"),
		readOnly("@achievement_score"),
		flag("@is_hc"),
		flag("@has_rights"),
		flag("@is_group_admin"),
		flag("@is_owner"),
		writable("@position", ["x", "y"]),
		writableLabelled("@direction"),
		readOnly("@altitude"),
		readOnly("@team", [writable("score"), labelled("color"), labelled("type")]),
		variable("value", "text", "write", "remove")("@handitem"),
		labelled("@effect"),
		flag("@is_frozen"),
		flag("@is_muted"),
		flag("@is_trading"),
		flag("@is_camera_controlled"),
		writableLabelled("@wired_effect"),
		readOnly("@favourite_group_id"),
		labelled("@dance"),
		labelled("@sign"),
		flag("@is_idle"),
		readOnly("@room_entry", [labelled("method"), "teleport_id"]),
		readOnly("@user_id"),
		readOnly("@pet_id"),
		readOnly("@bot_id"),
		readOnly("@transaction", [
			flag("in_trade"),
			"start_time",
			"contract_id",
			labelled("state"),
			flag("can_accept"),
			"current_multiplier",
		]),
	],
	global: [
		created("wired_club"),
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
			labelled("day_of_week"),
			"day_of_month",
			"day_of_year",
			"week_of_year",
			labelled("month_of_year"),
			"year",
		]),
	],
	context: [
		created("wired_club"),
		readOnly("@selector_furni_count"),
		readOnly("@selector_user_count"),
		readOnly("@signal_furni_count"),
		readOnly("@signal_user_count"),
		readOnly("@event", [
			readOnly("signal", ["antenna_id"]),
			labelled("chat", ["type", "style"]),
			readOnly("link", ["source_room_id"]),
			readOnly("variable_update", [
				"box_id",
				labelled("change_type"),
				"old_value",
				"new_value",
				"difference",
				labelled("change_origin"),
			]),
			readOnly("transaction_complete", [
				"multiplier",
				readOnly("deposit", ["furni_count", "coins_count"]),
				readOnly("withdrawal", ["furni_count", "coins_count"]),
			]),
			labelled("transaction_failed", ["reason"]),
		]),
	],
};
