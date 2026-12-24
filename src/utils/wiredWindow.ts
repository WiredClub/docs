// Comportamento de <WiredWindow />. O componente entrega o HTML pronto e a
// configuração em JSON; aqui fica o estado da janela e o que cada clique muda.

export type Target = "furni" | "user" | "global" | "context";

export interface VariableConfig {
	name: string;
	access: string[];
	children?: VariableConfig[];
}

/** `picks`: qual lista de mobis escolhidos a fonte usa (0 quando não usa nenhuma). */
export interface SourceConfig {
	text: string;
	picks: 0 | 1 | 2;
}

export interface SourceGroupConfig {
	groups: Record<string, SourceConfig[]>;
	initial: number;
}

export interface WindowConfig {
	target: Target;
	requires?: string;
	variables?: Record<Target, VariableConfig[]>;
	selects: { texts: string[]; initial: number; withoutOperand: number[] }[];
	amounts: { min: number; max: number; initial: number; step: number }[];
	reference?: SourceGroupConfig & { target: Target };
	sources: SourceGroupConfig[];
	confirm?: { title: string; body: string };
	/** A janela tem as duas listas de mobis escolhidos. */
	dualPicks: boolean;
	texts: Record<"error" | "invalid" | "number" | "between" | "ok" | "cancel" | "expand" | "collapse", string>;
}

interface State {
	target: Target;
	variables: Partial<Record<Target, string>>;
	selects: number[];
	choices: number[];
	/** Valores contados em passos, como no atraso. */
	amounts: number[];
	reference: {
		text: string;
		usesVariable: boolean;
		target: Target;
		/** Tipo escolhido no painel antes de "Usar o mesmo mobi ou usuário" valer. */
		independentTarget: Target;
		sameHolder: boolean;
		variables: Partial<Record<Target, string>>;
	};
	sources: Record<string, number>[];
	referenceSources: Record<string, number>;
	delay: { mode: number; values: [number, number] };
	checks: boolean[];
	activePicks: 1 | 2;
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
const DECIMAL = /^(\d+[.,]?|\d*[.,]\d{1,2})$/;

const toNumber = (text: string) => Number(text.replace(",", "."));
/** Valor mostrado para uma quantidade de passos, sem os zeros do final. */
const fromSteps = (steps: number, step: number) => String(Number((steps * step).toFixed(2)));

const originOf = (path: string) =>
	path.startsWith("@") ? "internal" : path.startsWith("~") ? "dynamic" : "user_created";

export class WiredWindow extends HTMLElement {
	private config!: WindowConfig;
	private state!: State;
	private history: Partial<Record<Target, string[]>> = {};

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
		this.addEventListener("scroll", (event) => this.onScroll(event), true);
		document.addEventListener("pointerdown", this.onOutside);
		this.reset();
	}

	disconnectedCallback() {
		document.removeEventListener("pointerdown", this.onOutside);
	}

	// ── Estado ─────────────────────────────────────────────────────

	private initialState(): State {
		const { config } = this;
		const reference = config.reference?.target ?? config.target;
		return {
			target: config.target,
			variables: {},
			selects: config.selects.map(({ initial }) => initial),
			choices: this.all("[data-choices]").map(({ dataset }) => Number(dataset.choices)),
			amounts: config.amounts.map(({ initial, step }) => Math.round(initial / step)),
			reference: {
				text: "0",
				usesVariable: false,
				target: reference,
				independentTarget: reference,
				sameHolder: false,
				variables: {},
			},
			sources: config.sources.map(() => ({})),
			referenceSources: {},
			delay: { mode: 0, values: [0, 0] },
			checks: this.all<HTMLInputElement>("[data-check]").map(({ defaultChecked }) => defaultChecked),
			activePicks: 1,
		};
	}

	private reset() {
		this.closePopups();
		this.state = this.initialState();
		for (const picker of this.all("[data-picker]")) picker.dataset.tab = "user_created";
		for (const select of this.all("[data-section='select']")) {
			for (const option of this.all("[data-advanced]", select)) option.hidden = true;
			const more = select.querySelector<HTMLElement>("[data-show-advanced]");
			if (more) more.hidden = false;
		}
		for (const field of this.all<HTMLInputElement>("[data-text]")) field.value = "";
		for (const button of this.all("[data-fold-toggle]")) this.toggleFold(button, false);
		this.toggleAdvanced(false);
		for (const section of this.all("[data-section='delay'], [data-section='amount']")) this.setNumberError(section, "");
		this.render(true);
	}

	private render(syncInputs = false) {
		const { state, config } = this;

		for (const section of this.all("[data-section='variable']")) {
			this.markTarget(section, state.target);
			const name = state.variables[state.target];
			const field = this.one(".ww-field-text", section);
			field.textContent = name ?? field.dataset.placeholder ?? "";
			field.classList.toggle("ww-placeholder", !name);
		}

		this.all("[data-section='select']").forEach((section, index) => {
			const selected = state.selects[index];
			this.one(".ww-field-text", section).textContent = config.selects[index].texts[selected];
			this.all("[data-option]", section).forEach((option, position) =>
				option.setAttribute("aria-selected", String(position === selected)),
			);
		});

		this.all("[data-choices]").forEach((group, index) => {
			this.all("[data-choice]", group).forEach((option, position) => {
				const checked = position === state.choices[index];
				option.setAttribute("aria-checked", String(checked));
				option.tabIndex = checked ? 0 : -1;
			});
		});
		this.all("[data-section='amount']").forEach((section, index) => this.renderAmount(section, index, syncInputs));

		this.all<HTMLInputElement>("[data-check]").forEach((input, index) => {
			input.checked = state.checks[index];
			if ("reveals" in input.dataset) {
				this.one("[data-revealed]", input.closest<HTMLElement>("[data-section]")!).hidden = !input.checked;
			}
		});
		this.all("[data-section='source']").forEach((section, index) =>
			this.renderSource(section, config.sources[index], state.sources[index], state.target),
		);
		if (config.reference) this.renderReference(syncInputs);
		this.renderDelay(syncInputs);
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
		const current = sources[chosen[group] ?? config.initial];

		this.one("[data-cycle] span", section).textContent = current.text;
		for (const arrow of this.all("[data-step]", section)) (arrow as HTMLButtonElement).disabled = sources.length < 2;

		const picking = section.querySelector<HTMLElement>(".ww-picking");
		if (!picking) return;
		picking.hidden = !this.config.dualPicks || !current.picks;
		picking.dataset.picks = String(current.picks);
		picking.setAttribute("aria-pressed", String(current.picks === this.state.activePicks));
	}

	// ── Valor referência ───────────────────────────────────────────

	private get referenceDisabled() {
		return this.config.selects.some(({ withoutOperand }, index) => withoutOperand.includes(this.state.selects[index]));
	}

	/** "Usar o mesmo mobi ou usuário" só existe entre variáveis do mesmo mobi ou usuário. */
	private get sameHolderAllowed() {
		const { target, reference } = this.state;
		return (target === "furni" || target === "user") && reference.target === target;
	}

	private get sameHolderActive() {
		const { reference } = this.state;
		return reference.usesVariable && reference.sameHolder && this.sameHolderAllowed;
	}

	private get referenceError() {
		const { reference } = this.state;
		if (this.referenceDisabled) return "";
		const valid = reference.usesVariable
			? !!reference.variables[reference.target]
			: NUMBER.test(reference.text) && this.isInt(reference.text);
		return valid ? "" : this.config.texts.invalid;
	}

	private isInt(text: string) {
		const value = Number(text);
		return value >= -2147483648 && value <= 2147483647;
	}

	private setReferenceText(text: string) {
		const { reference } = this.state;
		reference.text = text;
		reference.usesVariable = !NUMBER.test(text) && text !== "-" && text !== "+";
		if (reference.usesVariable) {
			const match = this.leaves(reference.target).find(({ path }) => path.toLowerCase() === text.toLowerCase());
			reference.variables[reference.target] = match?.path;
		}
		this.render();
	}

	private setReferenceVariable(path: string | undefined) {
		const { reference } = this.state;
		reference.usesVariable = true;
		reference.variables[reference.target] = path;
		reference.text = path ?? "";
	}

	private setReferenceTarget(target: Target) {
		const { reference } = this.state;
		reference.target = target;
		if (reference.usesVariable) reference.text = reference.variables[target] ?? "";
	}

	private renderReference(syncInput: boolean) {
		const { reference } = this.state;
		const section = this.one("[data-section='reference']");
		const field = this.one(".ww-reference", section);
		const input = this.one<HTMLInputElement>("input", field);
		const error = this.referenceError;

		if (syncInput || document.activeElement !== input) input.value = reference.text;
		section.classList.toggle("ww-disabled", this.referenceDisabled);
		for (const control of this.all<HTMLInputElement>("input, button", field)) control.disabled = this.referenceDisabled;
		field.classList.toggle("ww-invalid", !!error);
		input.setAttribute("aria-invalid", String(!!error));
		this.setBubble(section, error);

		const type = this.one(".ww-reference-type", field);
		type.hidden = !reference.usesVariable;
		type.className = `ww-reference-type ww-target--${reference.target}`;
		type.innerHTML = `<i class="ww-icon ww-icon--type-${reference.target}"></i>`;

		this.markTarget(section, reference.target);
		this.renderSource(section, this.config.reference!, this.state.referenceSources, reference.target);

		const same = this.one<HTMLInputElement>("[data-same-holder]", section);
		same.checked = reference.sameHolder;
		same.disabled = !this.sameHolderAllowed;
		this.one<HTMLFieldSetElement>("fieldset", section).disabled = this.sameHolderActive;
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

	private onClick(event: Event) {
		const target = event.target as HTMLElement;
		const button = target.closest<HTMLElement>("button");
		if (!button) {
			if (!target.closest("[data-popup], label")) this.closePopups();
			return;
		}

		const { dataset } = button;
		if (dataset.open) this.togglePopup(button);
		else if (dataset.dialog) this.closeDialog(dataset.dialog === "ok");
		else if (button.matches(".ww-target")) this.chooseTarget(button);
		else if (dataset.step) this.moveSource(button, Number(dataset.step));
		else if (dataset.tab) this.chooseTab(button);
		else if (button.matches(".ww-search-clear")) this.clearSearch(button);
		else if (button.matches(".ww-variable")) this.chooseVariable(button);
		else if (button.matches("[data-show-advanced]")) this.showAdvancedOptions(button);
		else if (dataset.delayMode) this.chooseDelayMode(button);
		else if (dataset.option) this.chooseOption(button);
		else if (dataset.choice) this.chooseChoice(button);
		else if (dataset.amountMove) this.moveAmount(button, Number(dataset.amountMove));
		else if (dataset.delayMove) this.moveDelay(Number(dataset.delayMove));
		else if (button.matches(".ww-picking")) this.choosePicks(button);
		else if (button.matches("[data-advanced-toggle]")) this.toggleAdvanced();
		else if (button.matches("[data-fold-toggle]")) this.toggleFold(button);
		else if (button.matches("[data-save]")) this.save();
		else if (button.matches("[data-reset]")) this.reset();
	}

	private onInput(event: Event) {
		const input = event.target as HTMLInputElement;
		if (input.matches("[data-delay-range]")) this.setDelay(Number(input.value));
		else if (input.matches("[data-delay-text]")) this.typeDelay(input.value);
		else if (input.matches("[data-amount-range]")) this.setAmount(input, Number(input.value));
		else if (input.matches("[data-amount-text]")) this.typeAmount(input);
		else if (input.matches(".ww-reference input")) this.setReferenceText(input.value);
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
			const { reference } = this.state;
			reference.sameHolder = input.checked;
			if (input.checked) this.setReferenceVariable(reference.variables[reference.target]);
			this.render(true);
		}
		if (input.matches("[data-check]")) {
			const index = this.all("[data-check]").indexOf(input);
			this.state.checks[index] = input.checked;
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
		const buttons = this.all<HTMLButtonElement>("button:not([hidden], :disabled)", group);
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
		const { state } = this;
		const error = this.config.reference ? this.referenceError : "";
		if (error) return this.openDialog(this.config.texts.error, error, false);

		this.remember(state.target, state.variables[state.target]);
		if (state.reference.usesVariable) this.remember(state.reference.target, state.reference.variables[state.reference.target]);
		for (const picker of this.all("[data-picker]")) this.renderVariables(picker);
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
		this.one(".ww-dialog-body", dialog).textContent = body.replaceAll("\\n", "\n");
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
		popup.hidden = false;
		button.setAttribute("aria-expanded", "true");

		const picker = popup.querySelector<HTMLElement>("[data-picker]");
		if (picker) {
			this.one<HTMLInputElement>(".ww-search", picker).value = this.selectedIn(picker) ?? "";
			this.renderVariables(picker);
		}
		popup
			.querySelector<HTMLElement>("[role='option'][aria-selected='true'], .ww-search")
			?.focus({ preventScroll: true });
	}

	private closePopups() {
		for (const picker of this.all("[data-picker][data-typed]")) this.finishTyping(picker);
		for (const popup of this.all("[data-popup]")) popup.hidden = true;
		for (const button of this.all("[data-open]")) button.setAttribute("aria-expanded", "false");
	}

	private chooseOption(button: HTMLElement) {
		const section = button.closest<HTMLElement>("[data-section]")!;
		this.state.selects[this.all("[data-section='select']").indexOf(section)] = Number(button.dataset.option);
		this.closePopups();
		this.render(true);
		this.one("[data-open]", section).focus();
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
		const wasActive = this.sameHolderActive;

		if (section.dataset.section === "reference") {
			state.reference.independentTarget = target;
			this.setReferenceTarget(target);
		} else {
			this.closePopups();
			state.target = target;
			if (wasActive && !this.sameHolderActive) this.setReferenceTarget(state.reference.independentTarget);
		}
		this.render(true);
		for (const picker of this.all("[data-picker]", section)) {
			this.one<HTMLInputElement>(".ww-search", picker).value = this.selectedIn(picker) ?? "";
			this.renderVariables(picker);
		}
	}

	private moveSource(button: HTMLElement, step: number) {
		const section = button.closest<HTMLElement>("[data-section]")!;
		const reference = section.dataset.section === "reference";
		const index = this.all("[data-section='source']").indexOf(section);
		const config = reference ? this.config.reference! : this.config.sources[index];
		const chosen = reference ? this.state.referenceSources : this.state.sources[index];
		const group = this.groupOf(config, reference ? this.state.reference.target : this.state.target);
		const total = config.groups[group].length;
		chosen[group] = ((chosen[group] ?? config.initial) + step + total) % total;
		this.render();
	}

	/** Só uma das duas listas recebe os mobis clicados, e a escolha vale para a janela toda. */
	private choosePicks(button: HTMLElement) {
		this.state.activePicks = Number(button.dataset.picks) as 1 | 2;
		this.render();
	}

	// ── Escolha de variável ────────────────────────────────────────

	private isReference(element: HTMLElement) {
		return element.closest<HTMLElement>("[data-section]")!.dataset.section === "reference";
	}

	private targetOf(element: HTMLElement) {
		return this.isReference(element) ? this.state.reference.target : this.state.target;
	}

	private selectedIn(picker: HTMLElement) {
		const { state } = this;
		if (!this.isReference(picker)) return state.variables[state.target];
		return state.reference.usesVariable ? state.reference.variables[state.reference.target] : undefined;
	}

	private select(picker: HTMLElement, path: string | undefined) {
		if (this.isReference(picker)) this.setReferenceVariable(path);
		else this.state.variables[this.state.target] = path;
		delete picker.dataset.typed;
	}

	private leaves(target: Target, requires?: string) {
		const result: { path: string; selectable: boolean }[] = [];
		const visit = (variables: VariableConfig[], parent: string) => {
			for (const { name, access, children } of variables) {
				const path = parent ? `${parent}.${name}` : name;
				if (children) visit(children, path);
				else result.push({ path, selectable: !requires || access.includes(requires) });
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
		const leaves = this.leaves(target, this.isReference(picker) ? undefined : this.config.requires);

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
		const picker = row.closest<HTMLElement>("[data-picker]")!;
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
		for (const submenu of this.all(".ww-submenu", from.closest<HTMLElement>("[data-picker]")!)) {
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
		const section = row.closest<HTMLElement>("[data-section]")!;
		this.select(row.closest<HTMLElement>("[data-picker]")!, row.dataset.path);
		this.closePopups();
		this.render(true);
		this.one("[data-open]", section).focus();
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
		this.one("[data-open]", picker.closest<HTMLElement>("[data-section]")!).focus();
	}

	/** Ao fechar a lista, o nome digitado por inteiro vale como escolha, e o campo vazio limpa. */
	private finishTyping(picker: HTMLElement) {
		if (picker.dataset.typed === undefined) return false;
		delete picker.dataset.typed;
		const text = this.one<HTMLInputElement>(".ww-search", picker).value;
		const requires = this.isReference(picker) ? undefined : this.config.requires;
		const match = this.leaves(this.targetOf(picker), requires).find(({ path, selectable }) => selectable && path === text);
		if (!match && text) return false;
		this.select(picker, match?.path);
		this.render(true);
		return true;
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
