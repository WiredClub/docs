// O que é próprio da janela de cada Interface Wired: a prévia editável, o teclado e as opções de cena.

import { ARROW_OF, CHAT_KEY } from "../data/wiredKeyboard";

const MAX_SCENE_OPTIONS = 20;
/** Tempo máximo entre os cliques de um clique duplo, em ms. */
const DOUBLE_CLICK = 500;

export abstract class WiredEditor {
	constructor(protected section: HTMLElement) {}

	/** Volta ao que a janela mostra quando é aberta. */
	abstract reset(): void;
	/** Trata o clique, se ele for em algo desta parte. */
	abstract click(button: HTMLElement, event: MouseEvent): boolean;
	/** Atualiza o que depende das caixas de marcar da janela. */
	render() {}
	/** Erro que impede salvar. */
	error() {
		return "";
	}

	protected one<T extends HTMLElement = HTMLElement>(selector: string, root: ParentNode = this.section) {
		return root.querySelector<T>(selector)!;
	}

	protected all<T extends HTMLElement = HTMLElement>(selector: string) {
		return [...this.section.querySelectorAll<T>(selector)];
	}
}

type Field = HTMLInputElement | HTMLTextAreaElement;

/** Prévia da Notificação, do Aviso e da Confirmação. */
class WiredPreview extends WiredEditor {
	private clicked?: { button: HTMLElement; at: number };

	constructor(section: HTMLElement) {
		super(section);
		section.addEventListener("keydown", (event) => this.onKeydown(event));
		section.addEventListener("focusout", ({ target }) => this.close(target as Field, true));
	}

	reset() {
		for (const button of this.all("[data-edit]")) {
			button.parentElement!.removeAttribute("data-editing");
			this.write(button, "");
		}
		this.showSecond(this.one("[data-second]")?.dataset.second === "always");
	}

	click(button: HTMLElement, { detail, timeStamp }: MouseEvent) {
		if ("secondAdd" in button.dataset || "secondRemove" in button.dataset) {
			const adding = "secondAdd" in button.dataset;
			this.showSecond(adding);
			this.one(adding ? "[data-edit='secondary']" : "[data-second-add]").focus({ preventScroll: true });
			return true;
		}
		if (!("edit" in button.dataset)) return false;
		// Pelo teclado (`detail` 0), basta acionar o texto uma vez.
		const double = this.clicked?.button === button && timeStamp - this.clicked.at < DOUBLE_CLICK;
		this.clicked = { button, at: timeStamp };
		if (!detail || double) this.open(button);
		return true;
	}

	private showSecond(shown: boolean) {
		this.one(".ww-preview").toggleAttribute("data-two-buttons", shown);
	}

	private open(button: HTMLElement) {
		const box = button.parentElement!;
		const field = this.one<Field>("[data-edit-field]", box);
		this.clicked = undefined;
		field.value = button.dataset.text || (this.isButton(button) ? button.dataset.initial! : "");
		// O campo ocupa o começo da área, que pode estar rolada.
		box.scrollTop = 0;
		box.setAttribute("data-editing", "");
		field.focus({ preventScroll: true });
		field.select();
	}

	private close(field: Field, keep: boolean) {
		const box = field.closest<HTMLElement>("[data-editing]");
		if (!box || !field.matches("[data-edit-field]")) return;
		box.removeAttribute("data-editing");
		const button = this.one("[data-edit]", box);
		const untouched = this.isButton(button) && !button.dataset.text && field.value === button.dataset.initial;
		if (keep) this.write(button, untouched ? "" : field.value);
	}

	/** Um texto vazio volta a mostrar o inicial. */
	private write(button: HTMLElement, text: string) {
		button.dataset.text = text;
		button.textContent = text || button.dataset.initial!;
	}

	private isButton({ dataset }: HTMLElement) {
		return dataset.edit === "primary" || dataset.edit === "secondary";
	}

	/** Enter guarda o texto e Esc desfaz. Na mensagem, Enter pula uma linha e Ctrl + Enter guarda. */
	private onKeydown(event: KeyboardEvent) {
		const field = event.target as Field;
		const saves = event.key === "Enter" && (event.ctrlKey || field.tagName === "INPUT");
		if (!field.matches("[data-edit-field]") || (!saves && event.key !== "Escape")) return;
		event.preventDefault();
		event.stopPropagation();
		const button = this.one("[data-edit]", field.parentElement!);
		this.close(field, saves);
		button.focus({ preventScroll: true });
	}
}

class WiredKeyboard extends WiredEditor {
	private selected = new Set<string>();

	reset() {
		this.selected = new Set(this.all("[data-selected]").map(({ dataset }) => dataset.keyboardKey!));
	}

	click(button: HTMLElement) {
		const name = button.dataset.keyboardKey;
		if (!name) return false;
		if (button.getAttribute("aria-disabled") !== "true") {
			if (!this.selected.delete(name)) this.selected.add(name);
			this.render();
		}
		return true;
	}

	/** Com as teclas WASD associadas às setas, elas mostram as setas e não podem ser escolhidas. */
	override render() {
		const bound = this.one<HTMLInputElement>("[data-id='bind_wasd']").checked;
		for (const button of this.all("[data-keyboard-key]")) {
			const name = button.dataset.keyboardKey!;
			const shown = (bound && ARROW_OF[name]) || name;
			button.setAttribute("aria-pressed", String(this.selected.has(shown)));
			button.setAttribute("aria-disabled", String(shown !== name || name === CHAT_KEY));
			if (name !== CHAT_KEY) button.title = `keyboard.key_${shown}`;
		}
	}

	override error() {
		return this.section.querySelector("[aria-pressed='true']") ? "" : this.section.dataset.none!;
	}
}

class WiredScene extends WiredEditor {
	reset() {
		for (const row of this.rows.slice(1)) row.remove();
		this.number();
	}

	click(button: HTMLElement) {
		if ("sceneAdd" in button.dataset) {
			const row = this.rows[0].cloneNode(true) as HTMLElement;
			for (const input of row.querySelectorAll("input")) input.value = "";
			this.one("[data-scene-options]").append(row);
			this.number();
			this.one("input", row).focus({ preventScroll: true });
			return true;
		}
		if (!("sceneRemove" in button.dataset)) return false;
		const row = button.closest<HTMLElement>(".ww-scene-option")!;
		const next = (row.nextElementSibling ?? row.previousElementSibling) as HTMLElement;
		row.remove();
		this.number();
		this.one("input", next).focus({ preventScroll: true });
		return true;
	}

	/** Uma opção sem ID usa a posição dela. */
	override error() {
		const ids = this.all<HTMLInputElement>("[data-scene-id]").map(({ value }, index) => value || String(index + 1));
		return new Set(ids).size < ids.length ? this.section.dataset.repeated! : "";
	}

	private get rows() {
		return this.all(".ww-scene-option");
	}

	private number() {
		const { rows } = this;
		rows.forEach((row, index) => {
			this.one("[data-scene-number]", row).textContent = String(index + 1);
			this.one<HTMLInputElement>("[data-scene-id]", row).placeholder = String(index + 1);
			this.one<HTMLButtonElement>("[data-scene-remove]", row).disabled = rows.length === 1;
		});
		this.one("[data-scene-add]").hidden = rows.length === MAX_SCENE_OPTIONS;
	}
}

const EDITORS: Record<string, new (section: HTMLElement) => WiredEditor> = {
	editor: WiredPreview,
	keyboard: WiredKeyboard,
	scene: WiredScene,
};

/** Escolhe o editor pela seção que a janela tem. As janelas dos outros Wireds não têm nenhum. */
export function createEditor(root: HTMLElement): WiredEditor | undefined {
	const section = root.querySelector<HTMLElement>("[data-section='editor'], [data-section='keyboard'], [data-section='scene']");
	if (!section) return undefined;
	return new EDITORS[section.dataset.section!](section);
}
