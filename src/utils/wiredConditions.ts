// As condições de um Wired: a lista de cada seção e a janela que edita uma por vez.

import { placeBeside } from "./wiredPopup";
import type { SourceConfig, State, Target, WiredWindow } from "./wiredWindow";

export class WiredConditions {
	/** O que cada condição adicionada guarda, pela linha dela. */
	private states = new Map<HTMLElement, State>();
	/** Linha da condição aberta. */
	private open?: HTMLElement;
	/** Tipo de menu escolhido no cabeçalho da janela. */
	private menu?: Target;
	private userSources?: SourceConfig[];

	constructor(
		private window: WiredWindow,
		private editor: WiredWindow,
	) {
		editor.addEventListener("click", ({ target }) => {
			const button = (target as HTMLElement).closest("button");
			if (button?.matches("[data-condition-close]")) this.close(true);
			// O botão da condição acompanha a comparação, que a janela só troca depois deste evento.
			if (button?.matches("[data-id='mode'] [data-option]")) setTimeout(() => this.open && this.summarize(this.open));
		});
		editor.addEventListener("keydown", ({ key }) => {
			// Com uma lista aberta, Esc fecha só ela.
			if (key === "Escape" && !editor.querySelector("[aria-expanded='true']")) this.close(true);
		});
		addEventListener("resize", () => this.place());
	}

	reset() {
		this.close();
		this.states.clear();
	}

	/** Trata o clique, se ele for em algo desta parte. */
	click(button: HTMLElement) {
		const section = button.closest<HTMLElement>("[data-section='conditions']");
		if (!section) return false;
		const row = button.closest<HTMLElement>("[data-condition]");
		if (!row) this.edit(this.rows(section).find((free) => !this.states.has(free))!);
		else if ("conditionRemove" in button.dataset) this.remove(row, section);
		else this.edit(row);
		return true;
	}

	render(menu: Target) {
		if (menu !== this.menu) this.changeMenu(menu);
		for (const section of this.window.querySelectorAll<HTMLElement>("[data-section='conditions']")) {
			const rows = this.rows(section);
			const count = rows.filter((row) => this.states.has(row)).length;
			for (const row of rows) row.hidden = !this.states.has(row);
			const counter = this.one("[data-conditions-count]", section);
			counter.textContent = counter.dataset.conditionsCount!.replace("%count%", String(count));
			this.one("[data-conditions-empty]", section).hidden = count > 0;
			this.one("[data-conditions-all]", section).hidden = !count;
			this.one("[data-condition-add]", section).hidden = count === rows.length;
		}
	}

	/** Primeiro erro das condições, na ordem em que aparecem. */
	error() {
		const { open } = this;
		let error = "";
		for (const row of this.added) {
			this.load(row);
			// Uma variável sem valor não pode ser comparada com um.
			const flag = this.editor.chosenIn("mode") === "matches" && this.editor.chosenIn("variable") === "flag";
			error = flag ? this.one("[data-error]", this.editor).dataset.error! : this.editor.saveError();
			if (error) break;
		}
		if (open) this.load(open);
		else this.editor.hidden = true;
		return error;
	}

	/** Fecha a janela e guarda as variáveis usadas na aba de recentes. */
	save() {
		this.close();
		for (const row of this.added) {
			this.load(row);
			this.editor.rememberVariables();
		}
		this.editor.hidden = true;
	}

	private get added() {
		return this.rows(this.window).filter((row) => this.states.has(row));
	}

	private rows(root: HTMLElement) {
		return [...root.querySelectorAll<HTMLElement>("[data-condition]")];
	}

	private one<T extends HTMLElement = HTMLElement>(selector: string, root: HTMLElement) {
		return root.querySelector<T>(selector)!;
	}

	private edit(row: HTMLElement) {
		this.close();
		this.load(row);
		this.summarize(row);
		this.open = row;
		const { title } = row.closest<HTMLElement>("[data-section]")!.dataset;
		this.one("[data-condition-title]", this.editor).textContent = title!;
		this.editor.setAttribute("aria-label", title!);
		this.render(this.menu!);
		this.place();
		this.one("[data-open]", this.editor).focus({ preventScroll: true });
	}

	private remove(row: HTMLElement, section: HTMLElement) {
		if (this.open === row) this.close();
		this.states.delete(row);
		this.render(this.menu!);
		this.one("[data-condition-add]", section).focus({ preventScroll: true });
	}

	private close(focus = false) {
		const { open } = this;
		this.open = undefined;
		// Uma variável digitada por inteiro vale como escolha quando a lista fecha.
		if (open) this.editor.closePopups();
		this.editor.hidden = true;
		if (!open) return;
		this.summarize(open);
		if (focus) this.one("[data-condition-edit]", open).focus({ preventScroll: true });
	}

	/** Mostra uma condição na janela. A que ainda não existe começa do zero. */
	private load(row: HTMLElement) {
		const { config } = this.editor;
		this.userSources ??= config.sources[0].groups.user;
		// O menu de um mobi não tem usuário clicado, então sobra só o acionador.
		const sources = this.menu === "user" ? this.userSources : this.userSources.slice(0, 1);
		for (const { groups } of [...config.sources, ...config.references]) groups.user = sources;
		for (const button of this.editor.querySelectorAll<HTMLElement>("[data-target='furni']")) button.hidden = this.menu === "user";
		this.editor.hidden = false;
		this.states.set(row, this.editor.load(this.states.get(row)));
	}

	/** O menu de um usuário não aceita variáveis de mobi, então elas dão lugar às globais. */
	private changeMenu(menu: Target) {
		this.menu = menu;
		for (const row of this.added) {
			const state = this.states.get(row)!;
			const [reference] = state.references;
			if (menu === "user") {
				if (state.target === "furni") state.target = "global";
				if (reference.target === "furni") this.editor.setReferenceTarget(reference, "global");
			} else {
				delete state.sources[0].chosen.user;
				delete reference.sources.user;
			}
			this.load(row);
			this.summarize(row);
		}
		if (this.open) this.load(this.open);
		else this.editor.hidden = true;
	}

	/** O botão de uma condição mostra a variável e a comparação dela. */
	private summarize(row: HTMLElement) {
		const { target, variables, references: [reference] } = this.states.get(row)!;
		const button = this.one("[data-condition-edit]", row);
		const variable = variables[target];
		const matches = this.editor.chosenIn("mode") === "matches";
		const value = reference.usesVariable ? (reference.variables[reference.target] ?? "?") : Number(reference.text) || 0;
		const comparison = matches ? `${this.editor.optionIn("comparison")} ${value}` : this.editor.optionIn("mode");
		this.one("span", button).textContent = variable ? `${variable} ${comparison}` : button.dataset.conditionEdit!;
	}

	/** A janela abre na altura da seção da condição. */
	private place() {
		if (!this.open) return;
		const section = this.open.closest<HTMLElement>("[data-section]")!;
		placeBeside(this.editor, this.window);
		const top = section.getBoundingClientRect().top - this.editor.offsetParent!.getBoundingClientRect().top;
		this.editor.style.top = `${top}px`;
	}
}
