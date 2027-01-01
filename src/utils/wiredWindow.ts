// Comportamento de <WiredWindow />. O componente entrega o HTML pronto e a
// configuração em JSON; aqui fica o estado da janela e o que cada clique muda.

import { COLUMN_TYPES, DEPENDENT_COLUMNS, nextColumn } from "../data/wiredColumns";
import { defaultWiredTheme, WIRED_THEME_KEY } from "../data/wiredThemes";
import { WiredConditions } from "./wiredConditions";
import { WiredContract } from "./wiredContract";
import { createEditor, type WiredEditor } from "./wiredEditors";
import { drawFloor, keyOf, tileAt, tilesBetween, type Tile } from "./wiredFloor";
import { xpForLevel } from "./wiredLevels";
import { WiredTrax } from "./wiredTrax";

export type Target = "furni" | "user" | "global" | "context";

export interface VariableConfig {
	name: string;
	access: string[];
	children?: VariableConfig[];
}

/** Opções escolhidas em outros campos, pelo `data-id` deles. Basta uma condição da lista valer. */
type Conditions = Record<string, string[]>[];

/** `picks`: qual lista de mobis escolhidos a fonte usa (0 quando não usa nenhuma). */
export interface SourceConfig {
	text: string;
	picks: 0 | 1 | 2;
}

export interface SourceGroupConfig {
	groups: Record<string, SourceConfig[]>;
	/** Posição da fonte que vem escolhida em cada grupo. Sem ela, vale a primeira. */
	initial: Record<string, number>;
}

interface SelectConfig {
	ids: string[];
	texts: string[];
	/** Posição da opção que vem escolhida, ou -1 quando o campo começa com `placeholder`. */
	initial: number;
	placeholder?: string;
	/** Quanto cada opção vale e a partir de quanto ela é escolhida quando a lista muda. */
	levels?: { value: number; from: number }[];
	notice?: { option: string; title: string; body: string };
}

interface ReferenceConfig extends SourceGroupConfig {
	target: Target;
	value: number;
	min: number;
	max: number;
	sameHolder: boolean;
	/** Quando vale, o campo pede uma variável com texto e pode ficar vazio. */
	textWhen?: Conditions;
}

export interface WindowConfig {
	target: Target;
	requires?: string;
	variables?: Record<Target, VariableConfig[]>;
	selects: SelectConfig[];
	amounts: { min: number; max: number; initial: number; step: number }[];
	numbers: { min: number; max: number; initial: number; decimal?: true }[];
	references: ReferenceConfig[];
	/** Quantos campos escolhem uma variável de contexto por conta própria. */
	captures: number;
	/** Entradas de interface que a lista mostra, pelo nome completo. */
	inputs?: { paths: string[]; placeholder: string; error: string };
	/** `target`: tipo que vem escolhido, nas fontes com os próprios botões de mobi e usuário. */
	sources: (SourceGroupConfig & { target?: Target })[];
	confirm?: { title: string; body: string };
	/** A janela tem as duas listas de mobis escolhidos. */
	dualPicks: boolean;
	texts: Record<
		"error" | "invalid" | "number" | "between" | "ok" | "cancel" | "expand" | "collapse" | "variableOrEmpty",
		string
	>;
	/** Erros das linhas de um dataframe. */
	rowErrors?: Record<"row" | "keyLength" | "keySyntax" | "keyRepeated" | "variable" | "repeated" | "nameLength" | "nameSyntax" | "nameReserved", string>;
}

interface Reference {
	text: string;
	usesVariable: boolean;
	target: Target;
	/** Tipo escolhido no painel antes de "Usar o mesmo mobi ou usuário" valer. */
	independentTarget: Target;
	sameHolder: boolean;
	variables: Partial<Record<Target, string>>;
	sources: Record<string, number>;
}

/** O que está escolhido em uma janela. */
export interface State {
	target: Target;
	variables: Partial<Record<Target, string>>;
	selects: number[];
	choices: number[];
	/** Valores contados em passos, como no atraso. */
	amounts: number[];
	numbers: number[];
	references: Reference[];
	/** Variável escolhida em cada campo que só aceita as de contexto. */
	captures: (string | undefined)[];
	/** Entrada escolhida em cada linha. A que ainda não tem nenhuma fica vazia. */
	inputs: string[];
	sources: { target?: Target; chosen: Record<string, number> }[];
	/** Pisos da vizinhança, o que o clique na grade faz e se ela está ampliada. */
	floor: { tiles: Set<string>; mode: string; large: boolean };
	delay: { mode: number; values: [number, number] };
	checks: boolean[];
	activePicks: 1 | 2;
	/** Variável que deu nome ao espaço de texto, quando a janela tem um. */
	namedAfter?: string;
}

interface VariableNode {
	name: string;
	path?: string;
	selectable: boolean;
	children: VariableNode[];
}

const MAX_HISTORY = 20;
const NUMBER = /^(-?\d+|0x[0-9a-f]+|0b[01]+)$/i;

/** Os dois modos do atraso guardam valores separados, contados em passos. */
const DELAY_MODES = [
	{ step: 0.5, max: 120, pattern: /^\d*([.,][05]?)?$/ },
	{ step: 0.05, max: 1200, pattern: /^\d*([.,](\d?|\d[05]))?$/ },
];

const INTEGER = /^\d+$/;
const SIGNED_INTEGER = /^-?\d+$/;
const DECIMAL = /^(\d+[.,]?|\d*[.,]\d{1,2})$/;

/** Metade da grade de vizinhança, sem contar o piso do meio: normal, ampliada e a parte em azul no começo. */
const SMALL_RADIUS = 5;
const LARGE_RADIUS = 10;
const INITIAL_RADIUS = 2;
const LARGE_WIDTH = 405;
const square = (radius: number): Tile[] => {
	const side = Array.from({ length: radius * 2 + 1 }, (_, index) => index - radius);
	return side.flatMap((x) => side.map((y) => ({ x, y })));
};

const toNumber = (text: string) => Number(text.replace(",", "."));
/** Valor mostrado para uma quantidade de passos, sem os zeros do final. */
const fromSteps = (steps: number, step: number) => String(Number((steps * step).toFixed(2)));

const originOf = (path: string) =>
	path.startsWith("@") ? "internal" : path.startsWith("~") ? "dynamic" : "user_created";

/** Troca o tema de todas as janelas da página. `save` guarda a escolha para as próximas. */
function setTheme(theme: string, save = true) {
	document.documentElement.dataset.wiredTheme = theme;
	document.dispatchEvent(new CustomEvent("wired-theme"));
	if (!save) return;
	try {
		localStorage.setItem(WIRED_THEME_KEY, theme);
	} catch {
		// Sem acesso ao armazenamento, o tema vale só até sair da página.
	}
}

// Acompanha a escolha feita em outra aba.
window.addEventListener("storage", ({ key, newValue }) => {
	if (key === WIRED_THEME_KEY) setTheme(newValue ?? defaultWiredTheme(), false);
});

export class WiredWindow extends HTMLElement {
	config!: WindowConfig;
	private state!: State;
	private history: Partial<Record<Target, string[]>> = {};
	/** Listas que já mostraram o aviso delas. O jogo só mostra na primeira vez. */
	private noticed = new Set<SelectConfig>();
	/** Só nas janelas dos Contratos. */
	private contract?: WiredContract;
	/** Só na janela do Reproduzir Som Trax. */
	private trax?: WiredTrax;
	/** Só nas janelas das Interfaces. */
	private editor?: WiredEditor;
	/** Só na janela do Item do Menu de Contexto. */
	private conditions?: WiredConditions;

	connectedCallback() {
		if (this.config) return;
		this.config = JSON.parse(this.one("[data-config]").textContent ?? "{}");

		const template = this.querySelector<HTMLTemplateElement>("[data-picker-template]");
		for (const picker of this.all("[data-picker]")) {
			if (template) picker.append(template.content.cloneNode(true));
		}

		this.addEventListener("click", (event) => this.onClick(event));
		this.addEventListener("input", (event) => this.onInput(event));
		this.addEventListener("change", (event) => this.onChange(event));
		this.addEventListener("keydown", (event) => this.onKeydown(event));
		this.addEventListener("pointerover", (event) => this.onHover(event));
		this.querySelector("[data-floor]")?.addEventListener("pointerdown", (event) => this.startDrawing(event as PointerEvent));
		this.addEventListener("scroll", (event) => this.onScroll(event), true);
		document.addEventListener("pointerdown", this.onOutside);
		document.addEventListener("wired-theme", this.markTheme);
		this.markTheme();
		this.contract = this.createContract();
		this.trax = this.createTrax();
		this.editor = createEditor(this);
		this.conditions = this.createConditions();
		this.reset();
	}

	disconnectedCallback() {
		document.removeEventListener("pointerdown", this.onOutside);
		document.removeEventListener("wired-theme", this.markTheme);
	}

	private markTheme = () => {
		const theme = document.documentElement.dataset.wiredTheme;
		for (const option of this.all("[data-theme-option]")) {
			option.setAttribute("aria-selected", String(option.dataset.themeOption === theme));
		}
	};

	// ── Estado ─────────────────────────────────────────────────────

	private initialState(): State {
		const { config } = this;
		return {
			target: config.target,
			variables: {},
			selects: config.selects.map(({ initial }) => initial),
			choices: this.all("[data-choices]").map(({ dataset }) => Number(dataset.choices)),
			amounts: config.amounts.map(({ initial, step }) => Math.round(initial / step)),
			numbers: config.numbers.map(({ initial }) => initial),
			references: config.references.map(({ target, value }) => ({
				text: String(value),
				usesVariable: false,
				target,
				independentTarget: target,
				sameHolder: false,
				variables: {},
				sources: {},
			})),
			captures: Array.from({ length: config.captures }, () => undefined),
			inputs: [""],
			sources: config.sources.map(({ target }) => ({ target, chosen: {} })),
			floor: { tiles: new Set(square(INITIAL_RADIUS).map(keyOf)), mode: "add", large: false },
			delay: { mode: 0, values: [0, 0] },
			checks: this.all<HTMLInputElement>("[data-check]").map(({ defaultChecked }) => defaultChecked),
			activePicks: 1,
		};
	}

	private reset() {
		this.closePopups();
		this.contract?.reset();
		this.trax?.reset();
		this.editor?.reset();
		this.conditions?.reset();
		this.state = this.initialState();
		for (const picker of this.all("[data-picker]")) picker.dataset.tab = "user_created";
		for (const select of this.all("[data-select]")) {
			for (const option of this.all("[data-advanced]", select)) option.hidden = true;
			const more = select.querySelector<HTMLElement>("[data-show-advanced]");
			if (more) more.hidden = false;
		}
		for (const field of this.all<HTMLInputElement>("[data-text]")) field.value = field.defaultValue;
		for (const button of this.all("[data-fold-toggle]")) this.toggleFold(button, button.dataset.foldToggle === "open");
		this.toggleAdvanced(false);
		for (const section of this.all("[data-section='delay'], [data-section='amount']")) this.setNumberError(section, "");
		for (const input of this.all<HTMLInputElement>("[data-number]")) this.setInputError(input, "");
		this.render(true);
	}

	/** Mostra o que outra configuração guarda. Sem ela, a janela volta ao começo. */
	load(state?: State) {
		this.reset();
		if (state) {
			this.state = state;
			this.render(true);
		}
		return this.state;
	}

	private render(syncInputs = false) {
		const { state, config } = this;
		this.applyConditions();

		for (const section of this.all("[data-section='variable'], [data-section='header']")) this.markTarget(section, state.target);
		for (const section of this.all("[data-section='variable']")) this.renderVariable(section, state.variables[state.target]);
		this.all("[data-capture]").forEach((field, index) => this.renderVariable(field, state.captures[index]));

		this.all("[data-select]").forEach((section, index) => {
			const selected = state.selects[index];
			const { texts, placeholder = "" } = config.selects[index];
			this.one(".ww-field-text", section).textContent = texts[selected] ?? placeholder;
			this.all("[data-option]", section).forEach((option, position) =>
				option.setAttribute("aria-selected", String(position === selected)),
			);
		});

		this.all("[data-choices]").forEach((group, index) => {
			this.all("[data-choice]", group).forEach((option, position) => {
				const checked = position === state.choices[index];
				option.setAttribute("aria-checked", String(checked));
				option.tabIndex = checked ? 0 : -1;
				this.enableField(option, checked);
			});
		});
		this.all("[data-section='amount']").forEach((section, index) => this.renderAmount(section, index, syncInputs));

		this.all<HTMLInputElement>("[data-check]").forEach((input, index) => {
			input.checked = state.checks[index];
			if ("reveals" in input.dataset) {
				this.one("[data-revealed]", input.closest<HTMLElement>("[data-section]")!).hidden = !input.checked;
			}
			const number = input.closest("[data-check-number]")?.querySelector<HTMLInputElement>("[data-number]");
			if (number) number.disabled = !input.checked;
			if ("hasField" in input.dataset) this.enableField(input.closest<HTMLElement>("label")!, input.checked);
		});
		this.all<HTMLInputElement>("[data-number]").forEach((input, index) => {
			if (syncInputs) input.value = String(state.numbers[index]);
		});
		this.all("[data-section='source']").forEach((section, index) => {
			const { target = state.target, chosen } = state.sources[index];
			this.markTarget(section, target);
			this.renderSource(section, config.sources[index], chosen, target);
		});
		this.all("[data-reference]").forEach((field, index) => this.renderReference(field, index, syncInputs));
		this.followVariable();
		this.contract?.render();
		this.editor?.render();
		this.conditions?.render(state.target);
		this.renderLevels();
		this.renderColumns();
		this.renderInputs();
		this.renderFloor();
		this.renderDelay(syncInputs);
	}

	private renderVariable(section: HTMLElement, name?: string) {
		const field = this.one(".ww-field-text", section);
		field.textContent = name ?? field.dataset.placeholder ?? "";
		field.classList.toggle("ww-placeholder", !name);
	}

	/** O nome vazio, ou que ainda é o da variável anterior, acompanha a variável escolhida. */
	private followVariable() {
		const input = this.querySelector<HTMLInputElement>("[data-name]");
		if (!input) return;
		const { state } = this;
		const flat = (path = "") => path.replace("@", "").replace("~", "").replaceAll(".", "_");
		const { follows } = input.dataset;
		const path = follows ? this.optionIn(follows) : state.variables[state.target];
		if (path !== state.namedAfter && (!input.value || input.value === flat(state.namedAfter))) input.value = flat(path);
		state.namedAfter = path;
		this.renderName(input);
	}

	/** Texto da opção escolhida em uma lista, pelo `data-id` dela. */
	optionIn(id: string) {
		const index = this.all("[data-select]").indexOf(this.one(`[data-id="${id}"]`));
		return this.config.selects[index].texts[this.state.selects[index]];
	}

	/** O jogo troca os espaços por sublinhados e mostra como o nome entra no texto. */
	private renderName(input: HTMLInputElement) {
		const name = input.value.replace(/[^\w ]/g, "").replaceAll(" ", "_").toLowerCase();
		if (input.value !== name) input.value = name;
		const section = input.closest<HTMLElement>("[data-section]")!;
		if (section.dataset.mark) this.one("[data-name-preview]", section).textContent = `${section.dataset.mark}(${name})`;
	}

	private suggestLabels() {
		for (const input of this.all<HTMLInputElement>("[data-suggested]")) input.value = input.defaultValue;
	}

	private renderLevels() {
		const section = this.querySelector<HTMLElement>("[data-section='levels']");
		if (!section) return;
		const group = this.one(`[data-id="${section.dataset.mode}"]`);
		const mode = Number(this.chosenIn(section.dataset.mode!));
		const field = this.all("[data-option-field]", group)[mode];
		const inputs = this.all("[data-number]");
		const numbers = this.all("[data-number]", field).map((input) => this.state.numbers[inputs.indexOf(input)]);
		const text = field.querySelector("textarea")?.value ?? "";
		for (const xp of this.all("[data-level-xp]", section)) {
			const value = xpForLevel(Number(xp.dataset.levelXp), { mode, numbers, text });
			// O jogo não traduz este aviso.
			xp.textContent = value === null ? "Unreachable level" : String(value);
		}
	}

	/** O campo de uma opção vem logo depois dela e só vale com ela marcada. */
	private enableField(option: HTMLElement, enabled: boolean) {
		const field = this.fieldOf(option);
		if (field) field.disabled = !enabled;
	}

	/** Campo que só vale com a opção marcada. Entre os dois pode haver a explicação dela. */
	private fieldOf(option: HTMLElement) {
		const next = option.nextElementSibling;
		const field = next?.matches(".ww-note") ? next.nextElementSibling : next;
		return field?.matches("[data-option-field]") ? (field as HTMLFieldSetElement) : undefined;
	}

	private markTarget(section: HTMLElement, target: Target) {
		for (const button of this.all(".ww-target", section)) {
			const checked = button.dataset.target === target;
			button.setAttribute("aria-checked", String(checked));
			button.tabIndex = checked ? 0 : -1;
		}
	}

	private groupOf(config: SourceGroupConfig, target: Target) {
		return config.groups.fixed ? "fixed" : target;
	}

	private renderSource(section: HTMLElement, config: SourceGroupConfig, chosen: Record<string, number>, target: Target) {
		const group = this.groupOf(config, target);
		const sources = config.groups[group];
		const current = sources[chosen[group] ?? config.initial[group] ?? 0];

		this.one("[data-cycle] span", section).textContent = current.text;
		// As setas só apagam nas variáveis que não têm fonte, mesmo quando sobra uma fonte só.
		const sourceless = group === "global" || group === "context";
		for (const arrow of this.all<HTMLButtonElement>("[data-step]", section)) arrow.disabled = sourceless;

		const picking = section.querySelector<HTMLElement>(".ww-picking");
		if (!picking) return;
		picking.hidden = !this.config.dualPicks || !current.picks;
		picking.dataset.picks = String(current.picks);
		picking.setAttribute("aria-pressed", String(current.picks === this.state.activePicks));
	}

	// ── Campos que dependem de outros ──────────────────────────────

	/** O que está escolhido em um campo com `data-id`, no formato das condições. */
	chosenIn(id: string): string {
		if (id === "windowTarget") return this.state.target;
		if (id.endsWith(".created")) {
			const path = this.state.variables[this.state.target];
			return !path ? "" : originOf(path) === "user_created" ? "on" : "off";
		}
		if (id.endsWith(".text")) {
			const path = this.state.variables[this.state.target];
			return !path ? "" : this.leaves(this.state.target, "text").some((leaf) => leaf.selectable && leaf.path === path) ? "on" : "off";
		}
		const { state, config } = this;
		const field = this.one(`[data-id="${id}"]`);
		const position = (selector: string) => this.all(selector).indexOf(field);

		if ("select" in field.dataset) {
			const index = position("[data-select]");
			return config.selects[index].ids[state.selects[index]];
		}
		if ("choices" in field.dataset) return String(state.choices[position("[data-choices]")]);
		if ("check" in field.dataset) return state.checks[position("[data-check]")] ? "on" : "off";
		if (field.dataset.section === "rules") return this.contract!.hasCredits(field) ? "on" : "off";
		if (field.dataset.section === "source") return state.sources[position("[data-section='source']")].target ?? state.target;
		const variable = this.leaves(state.target).find(({ path }) => path === state.variables[state.target]);
		return !variable ? "" : variable.access.includes("value") ? "value" : "flag";
	}

	private holds(conditions: Conditions) {
		return conditions.some((condition) =>
			Object.entries(condition).every(([id, values]) => values.includes(this.chosenIn(id))),
		);
	}

	/** Esconde e desativa o que depende de outros campos, na ordem em que aparece na janela. */
	private applyConditions() {
		const parse = (value: string) => JSON.parse(value) as Conditions;
		for (const element of this.all("[data-shown-when]")) {
			element.hidden = !this.holds(parse(element.dataset.shownWhen!));
			// Uma opção marcada que saiu da lista dá lugar a outra.
			if (element.hidden && "option" in element.dataset) this.replaceOption(element);
			if (element.hidden && "choice" in element.dataset) this.replaceChoice(element);
		}
		for (const element of this.all<HTMLFieldSetElement>("[data-disabled-when]")) {
			element.disabled = this.holds(parse(element.dataset.disabledWhen!));
			if (element.disabled && "choice" in element.dataset) this.replaceChoice(element);
		}
	}

	private replaceOption(option: HTMLElement) {
		const select = option.closest<HTMLElement>("[data-select]")!;
		const index = this.all("[data-select]").indexOf(select);
		if (this.state.selects[index] !== Number(option.dataset.option)) return;
		const { levels, placeholder } = this.config.selects[index];
		if (placeholder) {
			this.state.selects[index] = -1;
			return;
		}
		const shown = this.all("[data-option]", select)
			.filter(({ dataset }) => !dataset.shownWhen || this.holds(JSON.parse(dataset.shownWhen)))
			.map(({ dataset }) => Number(dataset.option));
		const value = levels?.[this.state.selects[index]].value ?? 0;
		this.state.selects[index] = shown.filter((position) => levels && levels[position].from <= value).at(-1) ?? shown[0];
	}

	private replaceChoice(choice: HTMLElement) {
		const group = choice.closest<HTMLElement>("[data-choices]")!;
		const index = this.all("[data-choices]").indexOf(group);
		if (this.state.choices[index] !== Number(choice.dataset.choice)) return;
		const next = this.all("[data-choice]", group).find(({ dataset }) => !dataset.shownWhen && !dataset.disabledWhen);
		this.state.choices[index] = Number(next?.dataset.choice ?? 0);
	}

	// ── Número ou variável ─────────────────────────────────────────

	/** O campo de número ou variável onde está um elemento, ou `null` fora de um. */
	private referenceOf(element: HTMLElement) {
		const field = element.closest<HTMLElement>("[data-reference]");
		if (!field) return null;
		const index = this.all("[data-reference]").indexOf(field);
		return { index, field, reference: this.state.references[index], config: this.config.references[index] };
	}

	/** "Usar o mesmo mobi ou usuário" só existe entre variáveis do mesmo mobi ou usuário. */
	private sameHolderAllowed({ target }: Reference) {
		return (this.state.target === "furni" || this.state.target === "user") && target === this.state.target;
	}

	private sameHolderActive(reference: Reference) {
		return reference.usesVariable && reference.sameHolder && this.sameHolderAllowed(reference);
	}

	/** O campo pede uma variável com texto, como no "Texto da variável" de um dataframe. */
	private needsText({ textWhen }: ReferenceConfig) {
		return !!textWhen && this.holds(textWhen);
	}

	private referenceError(reference: Reference, config: ReferenceConfig) {
		const needsText = this.needsText(config);
		const { text, usesVariable, target } = reference;
		if (needsText && !text) return "";
		const valid = usesVariable
			? this.leaves(target, needsText ? "text" : "value").some(
					({ path, selectable }) => selectable && path === reference.variables[target],
				)
			: !needsText && NUMBER.test(text) && Number(text) >= config.min && Number(text) <= config.max;
		return valid ? "" : needsText ? this.config.texts.variableOrEmpty : this.config.texts.invalid;
	}

	private setReferenceText(reference: Reference, config: ReferenceConfig, text: string) {
		reference.text = text;
		reference.usesVariable = !NUMBER.test(text) && text !== "-" && text !== "+";
		if (reference.usesVariable) {
			const requires = this.needsText(config) ? "text" : "value";
			const match = this.leaves(reference.target, requires).find(
				({ path, selectable }) => selectable && path.toLowerCase() === text.toLowerCase(),
			);
			reference.variables[reference.target] = match?.path;
		}
		this.render();
	}

	private setReferenceVariable(reference: Reference, path: string | undefined) {
		reference.usesVariable = true;
		reference.variables[reference.target] = path;
		reference.text = path ?? "";
	}

	setReferenceTarget(reference: Reference, target: Target) {
		reference.target = target;
		if (reference.usesVariable) reference.text = reference.variables[target] ?? "";
	}

	/** Ao trocar entre número e texto, o jogo limpa o que não serve para o novo tipo. */
	private fitReferences() {
		this.config.references.forEach((config, index) => {
			const reference = this.state.references[index];
			if (!config.textWhen || !this.referenceError(reference, config)) return;
			const needsText = this.needsText(config);
			reference.text = needsText ? "" : "0";
			reference.usesVariable = needsText;
			reference.variables = {};
		});
	}

	private renderReference(field: HTMLElement, index: number, syncInput: boolean) {
		const reference = this.state.references[index];
		const config = this.config.references[index];
		const box = this.one(".ww-reference", field);
		const input = this.one<HTMLInputElement>("input", box);
		const error = this.isActive(field) ? this.referenceError(reference, config) : "";

		if (syncInput || document.activeElement !== input) input.value = reference.text;
		box.classList.toggle("ww-invalid", !!error);
		input.setAttribute("aria-invalid", String(!!error));
		this.setBubble(field, error);

		const type = this.one(".ww-reference-type", box);
		type.hidden = !reference.usesVariable;
		type.className = `ww-reference-type ww-target--${reference.target}`;
		type.innerHTML = `<i class="ww-icon ww-icon--type-${reference.target}"></i>`;

		// Sem o quadro das fontes, o campo só aceita um tipo de variável.
		const source = field.querySelector<HTMLFieldSetElement>("fieldset");
		if (!source) return;
		this.markTarget(field, reference.target);
		this.renderSource(field, config, reference.sources, reference.target);

		const same = field.querySelector<HTMLInputElement>("[data-same-holder]");
		if (same) {
			same.checked = reference.sameHolder;
			same.disabled = !this.sameHolderAllowed(reference);
		}
		source.disabled = this.sameHolderActive(reference);
	}

	/** Um campo escondido ou desativado não é conferido. */
	private isActive(field: HTMLElement) {
		return !field.closest("[hidden], fieldset:disabled");
	}

	private setBubble(section: HTMLElement, text: string) {
		const bubble = this.one(".ww-bubble", section);
		bubble.textContent = text;
		bubble.hidden = !text;
	}

	// ── Eventos ────────────────────────────────────────────────────

	private onOutside = (event: Event) => {
		if (!this.contains(event.target as Node)) this.closePopups();
	};

	private onClick(event: MouseEvent) {
		const target = event.target as HTMLElement;
		const button = target.closest<HTMLElement>("button");
		if (!button) {
			if (!target.closest("[data-popup], label")) this.closePopups();
			return;
		}

		const { dataset } = button;
		if (this.contract?.click(button) || this.trax?.click(button) || this.conditions?.click(button) || this.editor?.click(button, event)) return;
		if (dataset.open) this.togglePopup(button);
		else if (dataset.dialog) this.closeDialog(dataset.dialog === "ok");
		else if (dataset.themeOption) this.chooseTheme(button);
		else if (button.matches(".ww-target")) this.chooseTarget(button);
		else if (dataset.step) this.moveSource(button, Number(dataset.step));
		else if (dataset.tab) this.chooseTab(button);
		else if (button.matches(".ww-search-clear")) this.clearSearch(button);
		else if (button.closest("[data-tree]")) this.chooseInput(button);
		else if (button.matches(".ww-variable")) this.chooseVariable(button);
		else if (dataset.floorMode) this.chooseFloorMode(dataset.floorMode);
		else if ("floorSize" in dataset) this.toggleFloorSize();
		else if ("inputAdd" in dataset) this.addInput();
		else if ("inputRemove" in dataset) this.removeInput(button);
		else if (button.matches("[data-show-advanced]")) this.showAdvancedOptions(button);
		else if (dataset.delayMode) this.chooseDelayMode(button);
		else if (dataset.option) this.chooseOption(button);
		else if (dataset.choice) this.chooseChoice(button);
		else if (dataset.amountMove) this.moveAmount(button, Number(dataset.amountMove));
		else if (dataset.delayMove) this.moveDelay(Number(dataset.delayMove));
		else if (button.matches(".ww-picking")) this.choosePicks(button);
		else if (button.matches("[data-advanced-toggle]")) this.toggleAdvanced();
		else if (button.matches("[data-fold-toggle]")) this.toggleFold(button);
		else if (button.matches("[data-suggest]")) this.suggestLabels();
		else if (button.matches("[data-save]")) this.save();
		else if (button.matches("[data-reset]")) this.reset();
	}

	private onInput(event: Event) {
		const input = event.target as HTMLInputElement;
		if (input.matches("[data-delay-range]")) this.setDelay(Number(input.value));
		else if (input.matches("[data-delay-text]")) this.typeDelay(input.value);
		else if (input.matches("[data-amount-range]")) this.setAmount(input, Number(input.value));
		else if (input.matches("[data-amount-text]")) this.typeAmount(input);
		else if (input.matches("[data-number]")) this.typeNumber(input);
		else if (input.matches("[data-name]")) this.renderName(input);
		else if (input.matches("[data-allowed]")) {
			input.value = input.value.replace(new RegExp(`[^${input.dataset.allowed}]`, "g"), "");
			this.renderLevels();
		}
		else if (input.matches(".ww-reference input")) {
			const { reference, config } = this.referenceOf(input)!;
			this.setReferenceText(reference, config, input.value);
		}
		else if (input.matches(".ww-search")) {
			const picker = input.closest<HTMLElement>("[data-picker]")!;
			picker.dataset.tab = "search";
			picker.dataset.typed = "";
			this.renderVariables(picker);
		}
	}

	private onChange(event: Event) {
		const input = event.target as HTMLInputElement;
		if (input.matches("[data-same-holder]")) {
			const { reference } = this.referenceOf(input)!;
			reference.sameHolder = input.checked;
			if (input.checked) this.setReferenceVariable(reference, reference.variables[reference.target]);
			this.render(true);
		}
		if (input.matches("[data-check]")) {
			const index = this.all("[data-check]").indexOf(input);
			this.state.checks[index] = input.checked;
			const nested = this.fieldOf(input.closest("label")!);
			if (!input.checked && nested && "clears" in nested.dataset) {
				for (const check of this.all("[data-check]", nested)) {
					this.state.checks[this.all("[data-check]").indexOf(check)] = false;
				}
			}
			this.render();
			if (input.checked && this.config.confirm) {
				this.openDialog(this.config.confirm.title, this.config.confirm.body, true, (accepted) => {
					if (!accepted) this.state.checks[index] = false;
					this.render();
					input.focus();
				});
			}
		}
	}

	private onKeydown(event: KeyboardEvent) {
		const target = event.target as HTMLElement;
		const { key } = event;

		if (key === "Escape") {
			if (this.querySelector(".ww-dialog")) return this.closeDialog(false);
			const open = this.querySelector<HTMLElement>("[data-open][aria-expanded='true']");
			this.closePopups();
			open?.focus();
			return;
		}
		if (key === "Enter" && target.matches(".ww-search")) {
			event.preventDefault();
			return this.confirmSearch(target.closest<HTMLElement>("[data-picker]")!);
		}
		if (key === "ArrowDown" && target.matches(".ww-search")) {
			event.preventDefault();
			target.closest("[data-picker]")!.querySelector<HTMLElement>(".ww-variable")?.focus();
			return;
		}
		if (key === "ArrowRight" && "group" in target.dataset) {
			event.preventDefault();
			this.openSubmenu(target)?.querySelector<HTMLElement>("button")?.focus({ preventScroll: true });
			return;
		}
		const submenu = target.closest<HTMLElement>(".ww-submenu");
		if (key === "ArrowLeft" && submenu) {
			event.preventDefault();
			const parent = Number(submenu.dataset.level) - 1;
			const row = submenu.parentElement!.querySelector<HTMLElement>(`[data-level="${parent}"] [aria-expanded="true"]`);
			if (row) this.closeSubmenus(row);
			row?.focus({ preventScroll: true });
			return;
		}

		const group = target.closest<HTMLElement>(
			"[role='listbox'], [role='radiogroup'], [role='tablist'], .ww-variables, .ww-submenu",
		);
		const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[key];
		if (!group || !step || target.tagName !== "BUTTON") return;
		event.preventDefault();
		const role = target.getAttribute("role");
		const buttons = this.all<HTMLButtonElement>("button:not([hidden], :disabled)", group).filter(
			(button) => button.getAttribute("role") === role,
		);
		const next = buttons[(buttons.indexOf(target as HTMLButtonElement) + step + buttons.length) % buttons.length];
		next.focus();
		if (group.matches("[role='radiogroup'], [role='tablist']")) next.click();
	}

	private onHover(event: PointerEvent) {
		if (event.pointerType !== "mouse") return;
		const row = (event.target as HTMLElement).closest<HTMLElement>(".ww-variable");
		if (!row) return;
		if ("group" in row.dataset) this.openSubmenu(row);
		else this.closeSubmenus(row);
	}

	private onScroll(event: Event) {
		const list = event.target as HTMLElement;
		if (list.matches?.(".ww-variables")) this.closeSubmenus(list);
	}

	// ── Janela ─────────────────────────────────────────────────────

	private save() {
		this.closePopups();
		const error = this.saveError();
		if (error) return this.openDialog(this.config.texts.error, error, false);
		this.contract?.close();
		this.conditions?.save();

		for (const input of this.all<HTMLInputElement>("[data-key]")) input.value = this.normalizeKey(input.value);
		this.rememberVariables();
	}

	/** Coloca as variáveis escolhidas na aba de recentes. */
	rememberVariables() {
		const { state } = this;
		this.remember(state.target, state.variables[state.target]);
		for (const { usesVariable, target, variables } of state.references) {
			if (usesVariable) this.remember(target, variables[target]);
		}
		for (const picker of this.all("[data-picker]")) this.renderVariables(picker);
	}

	/** Primeiro erro da janela, na ordem em que o jogo confere. */
	saveError() {
		const { rowErrors, inputs } = this.config;
		const { inputs: chosen } = this.state;
		const keys: string[] = [];
		if (inputs && chosen.join("") && (chosen.includes("") || new Set(chosen).size < chosen.length)) return inputs.error;
		if (rowErrors && this.config.captures) return this.captureError(rowErrors);
		const missing = this.missingError();
		if (missing) return missing;
		for (const field of this.all("[data-reference]")) {
			const { reference, config } = this.referenceOf(field)!;
			const error = this.isActive(field) ? this.referenceError(reference, config) : "";
			const row = field.closest<HTMLElement>("[data-row]");
			if (!row || !rowErrors) {
				if (error) return error;
				continue;
			}
			if (!this.isActive(row)) continue;

			const key = this.normalizeKey(this.one<HTMLInputElement>("[data-key]", row).value);
			const rowError = !key || key.length > 40 ? rowErrors.keyLength : !/^\w+$/.test(key) ? rowErrors.keySyntax : error;
			if (rowError) return rowErrors.row.replace("%number%", row.dataset.row!).replace("%error%", rowError);
			if (keys.includes(key)) return rowErrors.keyRepeated;
			keys.push(key);
		}
		return this.conditions?.error() || this.editor?.error() || "";
	}

	/** Erro do primeiro campo com um texto curto demais ou sem a variável de que precisa. */
	private missingError() {
		for (const field of this.all("[data-error]")) {
			if (field.closest("fieldset:disabled, [data-column][hidden]")) continue;
			const { min = 1, requiredWith } = field.dataset;
			if (requiredWith && !this.one<HTMLInputElement>(`[data-id="${requiredWith}"]`).value) continue;
			const missing =
				!(field instanceof HTMLInputElement) ? !this.selectedIn(field)
				: requiredWith ? !field.value.trim()
				: field.value.length < Number(min);
			if (missing) return field.dataset.error!;
		}
		return "";
	}

	/** Primeiro erro das linhas de um dataframe recebido. */
	private captureError(errors: NonNullable<WindowConfig["rowErrors"]>) {
		const keys: string[] = [];
		const destinations: string[] = [];
		for (const row of this.all("[data-section='capture']")) {
			if (!this.isActive(row)) continue;
			const index = Number(row.dataset.row) - 1;
			const key = this.normalizeKey(this.one<HTMLInputElement>("[data-key]", row).value);
			const name = this.one<HTMLInputElement>("[data-placeholder-name]", row);
			const usesVariable = !this.isActive(name);
			const variable = this.state.captures[index];
			const placeholder = this.normalizeKey(name.value);
			const keyError = !key || key.length > 40 ? errors.keyLength : !/^\w+$/.test(key) ? errors.keySyntax : "";
			const nameError =
				!placeholder || placeholder.length > 40 ? errors.nameLength
				: !/^\w+$/.test(placeholder) ? errors.nameSyntax
				: placeholder === "trigger_text" ? errors.nameReserved
				: "";
			const error = keyError || (!usesVariable ? nameError : variable ? "" : errors.variable);
			if (error) return errors.row.replace("%number%", row.dataset.row!).replace("%error%", error);
			if (keys.includes(key)) return errors.keyRepeated;
			keys.push(key);

			const destination = usesVariable ? `variable:${variable}` : placeholder;
			if (destinations.includes(destination)) return errors.repeated;
			destinations.push(destination);
		}
		return "";
	}

	/** O jogo guarda a chave de um dataframe em minúsculas e com sublinhados no lugar dos espaços. */
	private normalizeKey(key: string) {
		return key.trim().replaceAll(" ", "_").toLowerCase();
	}

	/** A aba de recentes só recebe a variável quando a configuração é salva. */
	private remember(target: Target, path?: string) {
		if (!path) return;
		const list = (this.history[target] ?? []).filter((item) => item !== path);
		this.history[target] = [path, ...list].slice(0, MAX_HISTORY);
	}

	private toggleAdvanced(expanded?: boolean) {
		const button = this.querySelector<HTMLElement>("[data-advanced-toggle]");
		if (!button) return;
		const open = expanded ?? button.getAttribute("aria-expanded") !== "true";
		button.setAttribute("aria-expanded", String(open));
		button.textContent = open ? this.config.texts.collapse : this.config.texts.expand;
		this.one("[data-advanced-sections]").hidden = !open;
	}

	private toggleFold(button: HTMLElement, expanded?: boolean) {
		const open = expanded ?? button.getAttribute("aria-expanded") !== "true";
		this.closePopups();
		button.setAttribute("aria-expanded", String(open));
		this.one("[data-fold]", button.closest<HTMLElement>("[data-section]")!).hidden = !open;
	}

	private dialogResult: ((accepted: boolean) => void) | null = null;

	private openDialog(title: string, body: string, cancel: boolean, result: ((accepted: boolean) => void) | null = null) {
		const dialog = document.createElement("div");
		dialog.className = "ww-dialog";
		dialog.innerHTML = `
			<div class="ww-dialog-box" role="alertdialog" aria-modal="true">
				<div class="ww-dialog-title"><span></span><button type="button" data-dialog="cancel" class="ww-dialog-close"></button></div>
				<div class="ww-dialog-body"></div>
				<div class="ww-dialog-actions"><button type="button" data-dialog="cancel" class="ww-dialog-cancel"></button><button type="button" data-dialog="ok" class="ww-dialog-ok"></button></div>
			</div>`;
		this.one(".ww-dialog-title span", dialog).textContent = title;
		this.one(".ww-dialog-body", dialog).textContent = body;
		this.one(".ww-dialog-close", dialog).setAttribute("aria-label", this.config.texts.cancel);
		this.one(".ww-dialog-box", dialog).setAttribute("aria-label", title);
		const cancelButton = this.one(".ww-dialog-cancel", dialog);
		cancelButton.textContent = this.config.texts.cancel;
		cancelButton.hidden = !cancel;
		this.one(".ww-dialog-ok", dialog).textContent = this.config.texts.ok;
		this.dialogResult = result;
		this.append(dialog);
		this.one(".ww-dialog-ok", dialog).focus({ preventScroll: true });
	}

	private closeDialog(accepted: boolean) {
		this.querySelector(".ww-dialog")?.remove();
		const result = this.dialogResult;
		this.dialogResult = null;
		result?.(accepted);
	}

	// ── Listas abertas ─────────────────────────────────────────────

	private togglePopup(button: HTMLElement) {
		const wasOpen = button.getAttribute("aria-expanded") === "true";
		this.closePopups();
		if (wasOpen) return;

		const popup = this.one("[data-popup]", button.closest<HTMLElement>("[data-popup-root]")!);
		// Uma lista sem nenhuma opção não abre.
		if (popup.dataset.popup === "select" && this.all("[data-option]", popup).every(({ hidden }) => hidden)) return;
		popup.hidden = false;
		button.setAttribute("aria-expanded", "true");

		const picker = popup.querySelector<HTMLElement>("[data-picker]");
		if (picker) {
			this.one<HTMLInputElement>(".ww-search", picker).value = this.selectedIn(picker) ?? "";
			this.renderVariables(picker);
		}
		if (popup.dataset.popup === "trax") this.trax!.place(popup);
		const tree = popup.querySelector<HTMLElement>("[data-tree] > .ww-variables");
		if (tree) {
			this.closeSubmenus(tree);
			const leaves = this.config.inputs!.paths.map((path) => ({ path, selectable: true }));
			tree.replaceChildren(...this.tree(leaves, false).map((node) => this.variableRow(node, tree)));
		}
		popup
			.querySelector<HTMLElement>("[role='option'][aria-selected='true'], .ww-search")
			?.focus({ preventScroll: true });
	}

	closePopups() {
		for (const picker of this.all("[data-picker][data-typed]")) this.finishTyping(picker);
		for (const popup of this.all("[data-popup]")) popup.hidden = true;
		for (const button of this.all("[data-open]")) button.setAttribute("aria-expanded", "false");
	}

	private chooseOption(button: HTMLElement) {
		const field = button.closest<HTMLElement>("[data-select]")!;
		const index = this.all("[data-select]").indexOf(field);
		const before = this.state.selects[index];
		this.state.selects[index] = Number(button.dataset.option);
		if (field.closest("[data-section='columns']")) this.fitColumns(field, before);
		this.closePopups();
		this.fitReferences();
		this.render(true);
		this.one("[data-open]", field).focus();

		const select = this.config.selects[index];
		if (select.notice?.option !== select.ids[this.state.selects[index]] || this.noticed.has(select)) return;
		this.noticed.add(select);
		this.openDialog(select.notice.title, select.notice.body, false, () => this.one("[data-open]", field).focus());
	}

	// ── Colunas do Placar ──────────────────────────────────────────

	/** As listas de tipo e largura de cada coluna, pela posição delas entre as listas da janela. */
	private columns() {
		const lists = this.all("[data-select]");
		return this.all("[data-column]").map((element) => {
			const [type, width] = this.all("[data-select]", element).map((list) => lists.indexOf(list));
			return {
				element,
				type,
				width,
				name: this.one<HTMLInputElement>("[data-column-name]", element),
				typeId: () => this.config.selects[type].ids[this.state.selects[type]],
			};
		});
	}

	/** Uma coluna nova começa com um tipo ainda sem uso. O nome e a largura que ninguém mudou acompanham o tipo. */
	private fitColumns(field: HTMLElement, before: number) {
		const columns = this.columns();
		const index = this.all("[data-select]").indexOf(field);
		const { ids } = this.config.selects[index];
		const { selects } = this.state;

		if (field.closest("[data-columns-count]")) {
			const [from, to] = [Number(ids[before]), Number(ids[selects[index]])].sort((a, b) => a - b);
			for (let position = from; position < to; position++) {
				const { type, width, name } = columns[position];
				const next = nextColumn(columns.slice(0, position).map(({ typeId }) => typeId()));
				selects[type] = this.config.selects[type].ids.indexOf(next);
				selects[width] = COLUMN_TYPES[next].width;
				name.value = COLUMN_TYPES[next].name;
			}
			return;
		}

		const column = columns.find(({ type }) => type === index);
		if (!column) return;
		const [old, now] = [COLUMN_TYPES[ids[before]], COLUMN_TYPES[column.typeId()]];
		if (column.name.value === old.name) column.name.value = now.name;
		if (selects[column.width] === old.width) selects[column.width] = now.width;
	}

	private renderColumns() {
		const count = this.querySelector<HTMLElement>("[data-columns-count] [data-select]");
		if (!count) return;
		const index = this.all("[data-select]").indexOf(count);
		const shown = Number(this.config.selects[index].ids[this.state.selects[index]]);
		const columns = this.columns();
		columns.forEach(({ element }, position) => (element.hidden = position >= shown));
		this.one("[data-columns-info]").hidden = !columns.slice(0, shown).some(({ typeId }) => DEPENDENT_COLUMNS.includes(typeId()));
	}

	// ── Contratos ──────────────────────────────────────────────────

	private createContract() {
		const element = this.querySelector<HTMLElement>("[data-element-window]");
		if (!element) return undefined;
		const type = this.all("[data-choices]").indexOf(this.one("[data-choices]", element));
		const input = this.one<HTMLInputElement>("[data-number]", element);
		const amount = this.all("[data-number]").indexOf(input);
		return new WiredContract(this, element, {
			read: () => ({ type: this.state.choices[type], amount: this.state.numbers[amount] }),
			write: (values) => {
				this.state.choices[type] = values.type;
				this.state.numbers[amount] = values.amount;
				this.setInputError(input, "");
				this.render(true);
			},
			render: () => this.render(),
			alert: (text) => this.openDialog(this.config.texts.error, text, false, () => input.focus()),
		});
	}

	// ── Cartuchos Trax ─────────────────────────────────────────────

	private createTrax() {
		const section = this.querySelector<HTMLElement>("[data-section='trax']");
		if (!section) return undefined;
		return new WiredTrax(section, {
			use: (sample) => {
				const { reference, config } = this.referenceOf(this.one("[data-reference]", section))!;
				const source = this.one(`[data-id="${section.dataset.source}"]`);
				this.state.choices[this.all("[data-choices]").indexOf(source)] = 0;
				this.setReferenceText(reference, config, sample);
			},
			close: () => {
				this.closePopups();
				this.one("[data-open='trax']").focus();
			},
		});
	}

	// ── Condições ──────────────────────────────────────────────────

	private createConditions() {
		const editor = this.nextElementSibling;
		return editor?.matches("[data-condition-window]") ? new WiredConditions(this, editor as WiredWindow) : undefined;
	}

	private chooseTheme(button: HTMLElement) {
		setTheme(button.dataset.themeOption!);
		this.closePopups();
		this.one("[data-open='theme']").focus();
	}

	private showAdvancedOptions(button: HTMLElement) {
		const options = this.all("[data-advanced]", button.parentElement!);
		for (const option of options) option.hidden = false;
		button.hidden = true;
		options[0]?.focus({ preventScroll: true });
	}

	private chooseChoice(button: HTMLElement) {
		const group = button.closest<HTMLElement>("[data-choices]")!;
		this.state.choices[this.all("[data-choices]").indexOf(group)] = Number(button.dataset.choice);
		this.render();
	}

	// ── Número com barra ───────────────────────────────────────────

	private amountOf(element: HTMLElement) {
		const section = element.closest<HTMLElement>("[data-section]")!;
		const index = this.all("[data-section='amount']").indexOf(section);
		return { section, index, ...this.config.amounts[index] };
	}

	private setAmount(element: HTMLElement, steps: number) {
		const { section, index, min, max, step } = this.amountOf(element);
		this.state.amounts[index] = Math.min(Math.round(max / step), Math.max(Math.round(min / step), steps));
		this.setNumberError(section, "");
		this.renderAmount(section, index, true);
	}

	private moveAmount(button: HTMLElement, direction: number) {
		this.setAmount(button, this.state.amounts[this.amountOf(button).index] + direction);
	}

	private typeAmount(input: HTMLInputElement) {
		const { section, index, min, max, step } = this.amountOf(input);
		const value = toNumber(input.value);
		if (!(step < 1 ? DECIMAL : INTEGER).test(input.value)) return this.setNumberError(section, this.config.texts.number);
		if (value < min || value > max) return this.setNumberError(section, this.betweenText(min, max));
		this.state.amounts[index] = Math.round(value / step);
		this.setNumberError(section, "");
		this.renderAmount(section, index, false);
	}

	private renderAmount(section: HTMLElement, index: number, syncInput: boolean) {
		const steps = this.state.amounts[index];
		const value = fromSteps(steps, this.config.amounts[index].step);
		const range = this.one<HTMLInputElement>("[data-amount-range]", section);
		range.value = String(steps);
		range.setAttribute("aria-valuetext", value);

		const input = section.querySelector<HTMLInputElement>("[data-amount-text]");
		if (input && syncInput) input.value = value;
		const label = section.querySelector<HTMLElement>("[data-amount-label]");
		if (label) label.textContent = label.dataset.amountLabel!.replace(/%\w+%/, value);
	}

	private typeNumber(input: HTMLInputElement) {
		const index = this.all("[data-number]").indexOf(input);
		const { min, max, decimal } = this.config.numbers[index];
		const value = toNumber(input.value);
		if (!(decimal ? DECIMAL : SIGNED_INTEGER).test(input.value)) return this.setInputError(input, this.config.texts.number);
		if (value < min || value > max) return this.setInputError(input, this.betweenText(min, max));
		this.state.numbers[index] = value;
		this.setInputError(input, "");
		this.renderLevels();
		this.renderFloor();
	}

	private setInputError(input: HTMLInputElement, text: string) {
		input.classList.toggle("ww-invalid", !!text);
		input.setAttribute("aria-invalid", String(!!text));
		this.setBubble(input.closest<HTMLElement>(".ww-number")!, text);
	}

	private betweenText(min: number, max: number) {
		return this.config.texts.between.replace("%min%", String(min)).replace("%max%", String(max));
	}

	private setNumberError(section: HTMLElement, text: string) {
		const field = section.querySelector<HTMLElement>(".ww-delay-field");
		if (!field) return;
		field.classList.toggle("ww-invalid", !!text);
		this.one("input", field).setAttribute("aria-invalid", String(!!text));
		this.setBubble(section, text);
	}

	// ── Tipo de variável e fontes ──────────────────────────────────

	private chooseTarget(button: HTMLElement) {
		const { state } = this;
		const target = button.dataset.target as Target;
		const section = button.closest<HTMLElement>("[data-section]")!;
		const inside = this.referenceOf(button);

		if (inside) {
			inside.reference.independentTarget = target;
			this.setReferenceTarget(inside.reference, target);
		} else if (section.dataset.section === "source") {
			state.sources[this.all("[data-section='source']").indexOf(section)].target = target;
		} else {
			this.closePopups();
			const wereSame = state.references.filter((reference) => this.sameHolderActive(reference));
			state.target = target;
			for (const reference of wereSame) {
				if (!this.sameHolderActive(reference)) this.setReferenceTarget(reference, reference.independentTarget);
			}
		}
		this.render(true);
		for (const picker of this.all("[data-picker]", inside?.field ?? section)) {
			this.one<HTMLInputElement>(".ww-search", picker).value = this.selectedIn(picker) ?? "";
			this.renderVariables(picker);
		}
	}

	private moveSource(button: HTMLElement, step: number) {
		const inside = this.referenceOf(button);
		const index = this.all("[data-section='source']").indexOf(button.closest<HTMLElement>("[data-section]")!);
		const config = inside?.config ?? this.config.sources[index];
		const target = (inside?.reference ?? this.state.sources[index]).target ?? this.state.target;
		const chosen = inside?.reference.sources ?? this.state.sources[index].chosen;
		const group = this.groupOf(config, target);
		const total = config.groups[group].length;
		chosen[group] = ((chosen[group] ?? config.initial[group] ?? 0) + step + total) % total;
		this.render();
	}

	/** Só uma das duas listas recebe os mobis clicados, e a escolha vale para a janela toda. */
	private choosePicks(button: HTMLElement) {
		this.state.activePicks = Number(button.dataset.picks) as 1 | 2;
		this.render();
	}

	// ── Escolha de variável ────────────────────────────────────────

	/** Posição da linha de dataframe onde está um elemento, ou -1 fora delas. */
	private captureOf(element: HTMLElement) {
		return this.all("[data-capture]").indexOf(element.closest<HTMLElement>("[data-capture]")!);
	}

	private targetOf(element: HTMLElement) {
		if (this.captureOf(element) >= 0) return "context";
		return this.referenceOf(element)?.reference.target ?? this.state.target;
	}

	/** O que uma variável precisa ter para servir no campo dessa lista. */
	private requiresIn(picker: HTMLElement) {
		const capture = this.all("[data-capture]")[this.captureOf(picker)];
		if (capture) return capture.dataset.capture;
		const inside = this.referenceOf(picker);
		if (!inside) return this.config.requires;
		return this.needsText(inside.config) ? "text" : "value";
	}

	private selectedIn(picker: HTMLElement) {
		const capture = this.captureOf(picker);
		if (capture >= 0) return this.state.captures[capture];
		const reference = this.referenceOf(picker)?.reference;
		if (!reference) return this.state.variables[this.state.target];
		return reference.usesVariable ? reference.variables[reference.target] : undefined;
	}

	private select(picker: HTMLElement, path: string | undefined) {
		const reference = this.referenceOf(picker)?.reference;
		const capture = this.captureOf(picker);
		if (capture >= 0) this.state.captures[capture] = path;
		else if (reference) this.setReferenceVariable(reference, path);
		else this.state.variables[this.state.target] = path;
		delete picker.dataset.typed;
	}

	private leaves(target: Target, requires?: string) {
		const result: { path: string; access: string[]; selectable: boolean }[] = [];
		const visit = (variables: VariableConfig[], parent: string) => {
			for (const { name, access, children } of variables) {
				const path = parent ? `${parent}.${name}` : name;
				if (children) visit(children, path);
				else result.push({ path, access, selectable: !requires || access.includes(requires) });
			}
		};
		visit(this.config.variables?.[target] ?? [], "");
		return result;
	}

	/** Monta a árvore pelos pontos do nome. `flatten` junta os grupos que ficaram com um item só. */
	private tree(leaves: { path: string; selectable: boolean }[], flatten: boolean) {
		const root: VariableNode = { name: "", selectable: false, children: [] };
		for (const { path, selectable } of leaves) {
			let node = root;
			for (const name of path.split(".")) {
				let child = node.children.find((item) => item.name === name);
				if (!child) node.children.push((child = { name, selectable: false, children: [] }));
				node = child;
			}
			node.path = path;
			node.selectable = selectable;
		}

		const single = (node: VariableNode): VariableNode | null =>
			!node.children.length ? node : node.children.length === 1 ? single(node.children[0]) : null;
		if (flatten) {
			root.children = root.children.map((node) => {
				const only = single(node);
				return only ? { ...only, name: only.path! } : node;
			});
		}
		return root.children;
	}

	private nodesFor(picker: HTMLElement) {
		const target = this.targetOf(picker);
		const tab = picker.dataset.tab ?? "user_created";
		const leaves = this.leaves(target, this.requiresIn(picker));

		if (tab === "all") return this.tree(leaves, false);
		if (tab === "recent") {
			const recent = (this.history[target] ?? []).flatMap((path) => leaves.filter((leaf) => leaf.path === path));
			return this.tree(recent, true);
		}
		if (tab === "search") {
			const text = this.one<HTMLInputElement>(".ww-search", picker).value.toLowerCase();
			const words = text.split(" ");
			return this.tree(text ? leaves.filter(({ path }) => words.every((word) => path.toLowerCase().includes(word))) : [], true);
		}
		return this.tree(leaves.filter(({ path }) => originOf(path) === tab), false);
	}

	private renderVariables(picker: HTMLElement) {
		const list = this.one(".ww-variables", picker);
		for (const button of this.all(".ww-tab", picker)) {
			const selected = button.dataset.tab === picker.dataset.tab;
			button.setAttribute("aria-selected", String(selected));
			button.tabIndex = selected ? 0 : -1;
		}
		this.one(".ww-search-clear", picker).hidden = !this.one<HTMLInputElement>(".ww-search", picker).value;

		this.closeSubmenus(list);
		const nodes = this.nodesFor(picker);
		list.replaceChildren(...nodes.map((node) => this.variableRow(node, list)));
		if (!nodes.length) {
			const empty = document.createElement("div");
			empty.className = "ww-empty";
			empty.textContent = list.dataset.empty ?? "";
			list.append(empty);
		}
	}

	private nodes = new WeakMap<HTMLElement, VariableNode>();

	private variableRow(node: VariableNode, list: HTMLElement) {
		const enabled = ({ selectable, children }: VariableNode): boolean => selectable || children.some(enabled);
		const row = document.createElement("button");
		row.type = "button";
		row.className = "ww-variable";
		row.textContent = node.name;
		if (node.path) row.dataset.path = node.path;
		if (node.children.length) {
			row.dataset.group = "";
			row.setAttribute("aria-haspopup", "menu");
			row.setAttribute("aria-expanded", "false");
		}
		if (!enabled(node)) {
			row.classList.add("ww-blocked");
			row.title = list.dataset.blocked ?? "";
			if (!node.children.length) row.setAttribute("aria-disabled", "true");
		} else if (!node.selectable) {
			row.title = list.dataset.groupOnly ?? "";
		}
		this.nodes.set(row, node);
		return row;
	}

	/** O grupo abre um menu ao lado da lista; sem espaço na tela, ele fica por cima. */
	private openSubmenu(row: HTMLElement): HTMLElement | null {
		const picker = row.closest<HTMLElement>("[data-picker], [data-tree]")!;
		const parent = row.closest<HTMLElement>("[data-level]")!;
		const level = Number(parent.dataset.level) + 1;
		if (row.getAttribute("aria-expanded") === "true") {
			return picker.querySelector<HTMLElement>(`.ww-submenu[data-level="${level}"]`);
		}

		this.closeSubmenus(row);
		row.setAttribute("aria-expanded", "true");
		const list = this.one(".ww-variables", picker);
		const submenu = document.createElement("div");
		submenu.className = "ww-submenu";
		submenu.dataset.level = String(level);
		submenu.append(...this.nodes.get(row)!.children.map((node) => this.variableRow(node, list)));
		picker.append(submenu);

		const base = picker.getBoundingClientRect();
		const from = parent.getBoundingClientRect();
		const line = row.getBoundingClientRect();
		const room = document.documentElement.clientWidth;
		const fits = from.right + submenu.offsetWidth <= room;
		submenu.style.left = `${(fits ? from.right : Math.max(8, room - submenu.offsetWidth - 8)) - base.left}px`;
		submenu.style.top = `${(fits ? line.top : line.bottom) - base.top}px`;
		return submenu;
	}

	private closeSubmenus(from: HTMLElement) {
		const container = from.closest<HTMLElement>("[data-level]")!;
		const level = Number(container.dataset.level);
		for (const submenu of this.all(".ww-submenu", from.closest<HTMLElement>("[data-picker], [data-tree]")!)) {
			if (Number(submenu.dataset.level) > level) submenu.remove();
		}
		for (const row of this.all("[data-group]", container)) row.setAttribute("aria-expanded", "false");
	}

	private chooseTab(button: HTMLElement) {
		const picker = button.closest<HTMLElement>("[data-picker]")!;
		picker.dataset.tab = button.dataset.tab;
		this.renderVariables(picker);
	}

	private chooseVariable(row: HTMLElement) {
		if (row.matches(".ww-blocked") || !row.dataset.path) {
			if ("group" in row.dataset) this.openSubmenu(row);
			return;
		}
		this.select(row.closest<HTMLElement>("[data-picker]")!, row.dataset.path);
		this.closePopups();
		this.render(true);
		this.one("[data-open]", row.closest<HTMLElement>("[data-popup-root]")!).focus();
	}

	private clearSearch(button: HTMLElement) {
		const picker = button.closest<HTMLElement>("[data-picker]")!;
		const search = this.one<HTMLInputElement>(".ww-search", picker);
		search.value = "";
		this.select(picker, undefined);
		this.render(true);
		this.renderVariables(picker);
		search.focus({ preventScroll: true });
	}

	/** Enter escolhe a variável digitada ou, na busca, o primeiro resultado. */
	private confirmSearch(picker: HTMLElement) {
		const first = this.nodesFor(picker)[0];
		if (!this.finishTyping(picker) && first?.path && first.selectable) this.select(picker, first.path);
		this.closePopups();
		this.render(true);
		this.one("[data-open]", picker.closest<HTMLElement>("[data-popup-root]")!).focus();
	}

	/** Ao fechar a lista, o nome digitado por inteiro vale como escolha, e o campo vazio limpa. */
	private finishTyping(picker: HTMLElement) {
		if (picker.dataset.typed === undefined) return false;
		delete picker.dataset.typed;
		const text = this.one<HTMLInputElement>(".ww-search", picker).value;
		const match = this.leaves(this.targetOf(picker), this.requiresIn(picker)).find(({ path, selectable }) => selectable && path === text);
		if (!match && text) return false;
		this.select(picker, match?.path);
		this.render(true);
		return true;
	}

	// ── Grade de vizinhança ────────────────────────────────────────

	/** Os campos x e y, na ordem em que aparecem entre os números da janela. */
	private rootFields() {
		return this.all<HTMLInputElement>("[data-section='floor'] [data-number]");
	}

	private renderFloor() {
		const canvas = this.querySelector<HTMLCanvasElement>("[data-floor]");
		if (!canvas) return;
		const { tiles, mode, large } = this.state.floor;
		const numbers = this.all("[data-number]");
		const [x, y] = this.rootFields().map((field) => this.state.numbers[numbers.indexOf(field)]);
		drawFloor(canvas, large ? LARGE_RADIUS : SMALL_RADIUS, tiles, { x, y });

		for (const button of this.all("[data-floor-mode]")) {
			const checked = button.dataset.floorMode === mode;
			button.setAttribute("aria-checked", String(checked));
			button.tabIndex = checked ? 0 : -1;
		}
		// Com pisos fora da grade normal, o jogo não deixa recolher.
		const outside = square(LARGE_RADIUS).some((tile) => Math.max(Math.abs(tile.x), Math.abs(tile.y)) > SMALL_RADIUS && tiles.has(keyOf(tile)));
		const size = this.one<HTMLButtonElement>("[data-floor-size]");
		const label = large ? "Recolher a grade" : "Ampliar a grade";
		size.disabled = outside;
		size.setAttribute("aria-pressed", String(large));
		size.setAttribute("aria-label", label);
		size.title = label;
		this.one(".ww-icon", size).className = `ww-icon ww-icon--${large ? "floor-reduce" : "message-editor"}`;
		this.style.width = large ? `${LARGE_WIDTH}px` : "";
	}

	private chooseFloorMode(mode: string) {
		this.state.floor.mode = mode;
		this.renderFloor();
	}

	private toggleFloorSize() {
		this.state.floor.large = !this.state.floor.large;
		this.renderFloor();
	}

	/** Desenha enquanto o ponteiro arrasta. Com Shift, marca um retângulo. */
	private startDrawing(event: PointerEvent) {
		const canvas = event.currentTarget as HTMLCanvasElement;
		const { floor } = this.state;
		const radius = floor.large ? LARGE_RADIUS : SMALL_RADIUS;
		const before = new Set(floor.tiles);
		const start = tileAt(canvas, radius, event);
		const rectangle = event.shiftKey && floor.mode !== "root";
		let last = start;

		const draw = (tile: Tile) => {
			if (Math.max(Math.abs(tile.x), Math.abs(tile.y)) > radius) return;
			if (floor.mode === "add") floor.tiles.add(keyOf(tile));
			else if (floor.mode === "remove") floor.tiles.delete(keyOf(tile));
			else this.setRoot(tile);
		};
		const move = (moved: PointerEvent) => {
			const tile = tileAt(canvas, radius, moved);
			if (tile.x === last.x && tile.y === last.y) return;
			if (rectangle) {
				floor.tiles = new Set(before);
				for (let x = Math.min(start.x, tile.x); x <= Math.max(start.x, tile.x); x++) {
					for (let y = Math.min(start.y, tile.y); y <= Math.max(start.y, tile.y); y++) draw({ x, y });
				}
			} else tilesBetween(last, tile).forEach(draw);
			last = tile;
			this.renderFloor();
		};
		const stop = () => {
			canvas.removeEventListener("pointermove", move);
			canvas.removeEventListener("pointerup", stop);
			canvas.removeEventListener("pointercancel", stop);
		};
		event.preventDefault();
		canvas.setPointerCapture(event.pointerId);
		canvas.addEventListener("pointermove", move);
		canvas.addEventListener("pointerup", stop);
		canvas.addEventListener("pointercancel", stop);
		draw(start);
		this.renderFloor();
	}

	private setRoot({ x, y }: Tile) {
		const numbers = this.all("[data-number]");
		this.rootFields().forEach((field, index) => {
			const value = index ? y : x;
			this.state.numbers[numbers.indexOf(field)] = value;
			field.value = String(value);
			this.setInputError(field, "");
		});
	}

	// ── Entradas de interface ──────────────────────────────────────

	private renderInputs() {
		const { inputs: config } = this.config;
		if (!config) return;
		const { inputs } = this.state;
		const rows = this.all("[data-input-row]");
		rows.forEach((row, index) => {
			row.hidden = index >= inputs.length;
			this.one(".ww-field-text", row).textContent = inputs[index]?.replaceAll(".", " > ") || config.placeholder;
			this.one<HTMLButtonElement>("[data-input-remove]", row).disabled = inputs.length < 2;
		});
		this.one("[data-input-add]").hidden = inputs.length >= rows.length;
	}

	private inputRowOf(element: HTMLElement) {
		return this.all("[data-input-row]").indexOf(element.closest<HTMLElement>("[data-input-row]")!);
	}

	private chooseInput(row: HTMLElement) {
		if (!row.dataset.path) return void this.openSubmenu(row);
		const index = this.inputRowOf(row);
		this.state.inputs[index] = row.dataset.path;
		this.closePopups();
		this.render();
		this.one("[data-open]", this.all("[data-input-row]")[index]).focus();
	}

	private addInput() {
		this.closePopups();
		this.state.inputs.push("");
		this.render();
	}

	private removeInput(button: HTMLElement) {
		this.closePopups();
		this.state.inputs.splice(this.inputRowOf(button), 1);
		this.render();
	}

	// ── Atraso ─────────────────────────────────────────────────────

	private get delayMode() {
		return DELAY_MODES[this.state.delay.mode];
	}

	private setDelay(steps: number) {
		const { delay } = this.state;
		delay.values[delay.mode] = Math.min(this.delayMode.max, Math.max(0, Math.round(steps)));
		this.setDelayError("");
		this.renderDelay(true);
	}

	private moveDelay(direction: number) {
		const { delay } = this.state;
		this.setDelay(delay.values[delay.mode] + direction);
	}

	private typeDelay(text: string) {
		const { delay } = this.state;
		const { step, max, pattern } = this.delayMode;
		const value = toNumber(text);

		if (!text || Number.isNaN(value) || !pattern.test(text)) return this.setDelayError(this.config.texts.number);
		if (value < 0 || value > max * step) return this.setDelayError(this.betweenText(0, max * step));
		delay.values[delay.mode] = Math.round(value / step);
		this.setDelayError("");
		this.renderDelay(false);
	}

	private setDelayError(text: string) {
		this.setNumberError(this.one("[data-section='delay']"), text);
	}

	private renderDelay(syncInput: boolean) {
		const section = this.querySelector<HTMLElement>("[data-section='delay']");
		if (!section) return;
		const { delay } = this.state;
		const { step, max } = this.delayMode;
		const value = fromSteps(delay.values[delay.mode], step);

		const range = this.one<HTMLInputElement>("[data-delay-range]", section);
		range.max = String(max);
		range.value = String(delay.values[delay.mode]);
		range.setAttribute("aria-valuetext", value);
		if (syncInput) this.one<HTMLInputElement>("[data-delay-text]", section).value = value;
		this.all("[data-delay-mode]", section).forEach((option, index) =>
			option.setAttribute("aria-selected", String(index === delay.mode)),
		);
		this.one("[data-open='delay-mode'] .ww-icon", section).className = `ww-icon ww-icon--${delay.mode ? "pulse-precise" : "pulse"}`;
	}

	private chooseDelayMode(button: HTMLElement) {
		this.state.delay.mode = Number(button.dataset.delayMode);
		this.setDelayError("");
		this.closePopups();
		this.renderDelay(true);
		this.one("[data-open='delay-mode']").focus();
	}

	// ── Atalhos ────────────────────────────────────────────────────

	private one<T extends HTMLElement = HTMLElement>(selector: string, root: ParentNode = this) {
		return root.querySelector<T>(selector)!;
	}

	private all<T extends HTMLElement = HTMLElement>(selector: string, root: ParentNode = this) {
		return [...root.querySelectorAll<T>(selector)];
	}
}

if (!customElements.get("wired-window")) customElements.define("wired-window", WiredWindow);
