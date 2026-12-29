// Os elementos de um contrato e a segunda janela, onde se escolhe cada um.

/** Quantos quadros um contrato pode ter e quantos elementos cabem em cada um. */
export const MAX_RULES = 3;
const MAX_ELEMENTS = 5;
/** O jogo aceita até 500 mobis por elemento. O limite dos créditos é o do próprio campo. */
const MAX_FURNI = 500;
/** Com menos letras que isso, a busca mostra a tabela toda. */
const MIN_SEARCH = 2;

const CREDITS = 0;
const FURNI = 1;

interface ContractElement {
	type: number;
	amount: number;
	/** Linha da tabela com o mobi escolhido. */
	furni?: HTMLElement;
}

/** O que esta parte usa da janela onde ela está. */
interface Host {
	/** Tipo e quantidade escolhidos na segunda janela. */
	read(): { type: number; amount: number };
	write(values: { type: number; amount: number }): void;
	render(): void;
	alert(text: string): void;
}

export class WiredContract {
	/** Os elementos de cada quadro, em cada seção do contrato. */
	private rules: ContractElement[][][] = [];
	private editing?: { rule: ContractElement[]; element?: ContractElement };
	private furni?: HTMLElement;

	constructor(
		private root: HTMLElement,
		private window: HTMLElement,
		private host: Host,
	) {
		this.one("[data-furni-search]").addEventListener("input", () => this.search());
	}

	reset() {
		this.rules = this.sections().map(() => [[]]);
		this.editing = undefined;
		this.window.hidden = true;
	}

	/** Um dos elementos dessa seção é de créditos. */
	hasCredits(section: HTMLElement) {
		return this.rules[this.sections().indexOf(section)].flat().some(({ type }) => type === CREDITS);
	}

	render() {
		this.sections().forEach((section, index) => {
			const rules = this.rules[index];
			this.all("[data-rule]", section).forEach((box, position) => {
				const elements = rules[position] ?? [];
				const add = this.one("[data-element-add]", box);
				box.hidden = position >= rules.length;
				add.hidden = elements.length >= MAX_ELEMENTS;
				for (const card of this.all(".ww-element", box)) card.remove();
				add.before(...elements.map((element) => this.card(element)));
			});
			const more = section.querySelector<HTMLButtonElement>("[data-rule-add]");
			if (more) more.disabled = rules.length >= MAX_RULES;
		});
	}

	/** Trata o clique, se ele for em algo desta parte. */
	click(button: HTMLElement) {
		const { dataset } = button;
		if ("elementAdd" in dataset) this.open(button);
		else if ("elementEdit" in dataset) this.open(button, this.elementOf(button));
		else if ("elementRemove" in dataset) this.removeElement(button);
		else if ("ruleAdd" in dataset) this.addRule(button);
		else if ("ruleRemove" in dataset) this.removeRule(button);
		else if (dataset.furni) this.choose(button);
		else if (!this.window.contains(button)) return false;
		else if ("save" in dataset) this.save();
		else if ("reset" in dataset) this.close();
		else return false;
		return true;
	}

	/** Fecha a segunda janela e devolve o foco para o quadro de onde ela saiu. */
	close() {
		if (this.window.hidden) return;
		const { rule, element } = this.editing!;
		this.editing = undefined;
		this.window.hidden = true;
		// O quadro pode ter sido removido com a segunda janela aberta.
		const box = this.all("[data-rule]")[this.boxIndex(rule)];
		if (!box) return;
		const card = this.all(".ww-element", box)[element ? rule.indexOf(element) : rule.length - 1];
		(card?.querySelector("button") ?? this.one("[data-element-add]", box)).focus({ preventScroll: true });
	}

	// ── Quadros ────────────────────────────────────────────────────

	private sections() {
		return this.all("[data-section='rules']");
	}

	/** A seção e o quadro onde está um botão. */
	private placeOf(button: HTMLElement) {
		const section = button.closest<HTMLElement>("[data-section]")!;
		const rules = this.rules[this.sections().indexOf(section)];
		const position = this.all("[data-rule]", section).indexOf(button.closest<HTMLElement>("[data-rule]")!);
		return { section, rules, position };
	}

	private elementOf(button: HTMLElement) {
		const { rules, position } = this.placeOf(button);
		const card = button.closest<HTMLElement>(".ww-element")!;
		return rules[position][this.all(".ww-element", card.parentElement!).indexOf(card)];
	}

	/** Posição do quadro entre todos os da janela, contando os escondidos. */
	private boxIndex(rule: ContractElement[]) {
		let before = 0;
		for (const [index, section] of this.sections().entries()) {
			const position = this.rules[index].indexOf(rule);
			if (position >= 0) return before + position;
			before += this.all("[data-rule]", section).length;
		}
		return -1;
	}

	private addRule(button: HTMLElement) {
		const { section, rules } = this.placeOf(button);
		rules.push([]);
		this.host.render();
		if (rules.length >= MAX_RULES) this.all("[data-element-add]", section)[rules.length - 1].focus();
	}

	private removeRule(button: HTMLElement) {
		const { section, rules, position } = this.placeOf(button);
		rules.splice(position, 1);
		this.host.render();
		this.one("[data-rule-add]", section).focus();
	}

	private removeElement(button: HTMLElement) {
		const { section, rules, position } = this.placeOf(button);
		const elements = rules[position];
		elements.splice(elements.indexOf(this.elementOf(button)), 1);
		this.host.render();
		this.all("[data-element-add]", section)[position].focus();
	}

	/** Desenho de um elemento: o ícone, a quantidade e o botão que remove. */
	private card(element: ContractElement) {
		const { type, amount, furni } = element;
		const name = `${amount} ${type === FURNI ? furni!.firstElementChild!.textContent : this.window.dataset.credits}`;
		const card = document.createElement("div");
		card.className = "ww-element";
		card.innerHTML = `<button type="button" data-element-edit></button><button type="button" class="ww-remove" data-element-remove></button>`;
		const [edit, remove] = this.all("button", card);
		edit.setAttribute("aria-label", `Editar ${name}`);
		edit.title = name;
		remove.setAttribute("aria-label", `Remover ${name}`);

		if (furni) edit.append(this.icon(furni));
		else edit.insertAdjacentHTML("beforeend", `<i class="ww-credits"></i>`);
		// O jogo só esconde a quantidade de um mobi sozinho.
		if (type === CREDITS || amount !== 1) {
			const label = document.createElement("span");
			label.textContent = String(amount);
			edit.append(label);
		}
		return card;
	}

	private icon(furni: HTMLElement) {
		const image = document.createElement("img");
		image.src = furni.dataset.icon!;
		image.alt = "";
		return image;
	}

	// ── Janela do elemento ─────────────────────────────────────────

	private open(button: HTMLElement, element?: ContractElement) {
		const { rules, position } = this.placeOf(button);
		this.editing = { rule: rules[position], element };
		const title = element ? this.window.dataset.edit! : this.window.dataset.add!;
		this.one("[data-frame-title]").textContent = title;
		this.window.setAttribute("aria-label", title);
		this.one<HTMLInputElement>("[data-furni-search]").value = "";
		this.search();
		this.choose(element?.furni);
		this.host.write(element ?? { type: CREDITS, amount: 1 });
		this.window.hidden = false;
		this.window.scrollIntoView({ block: "nearest" });
		this.one("[data-choice][aria-checked='true']").focus({ preventScroll: true });
	}

	private choose(furni?: HTMLElement) {
		this.furni = furni;
		for (const row of this.all("[data-furni]")) row.setAttribute("aria-selected", String(row === furni));
		this.one<HTMLInputElement>("[data-furni-code]").value = furni?.dataset.furni ?? "";
		this.one("[data-furni-icon]").replaceChildren(...(furni ? [this.icon(furni)] : []));
	}

	/** Mostra os mobis que têm todas as palavras digitadas no nome ou no código. */
	private search() {
		const text = this.one<HTMLInputElement>("[data-furni-search]").value.toLowerCase();
		const words = text.length < MIN_SEARCH ? [] : text.split(" ");
		const rows = this.all("[data-furni]");
		for (const row of rows) {
			const name = row.firstElementChild!.textContent!.toLowerCase();
			row.hidden = !words.every((word) => name.includes(word) || row.dataset.furni!.includes(word));
		}
		const count = this.one("[data-furni-count]");
		count.textContent = count.dataset.furniCount!.replace("%amount%", String(rows.filter(({ hidden }) => !hidden).length));
	}

	private save() {
		const { type, amount } = this.host.read();
		const furni = type === FURNI ? this.furni : undefined;
		const error = this.error(type, amount, furni);
		if (error) return this.host.alert(error);

		const { rule, element } = this.editing!;
		const saved: ContractElement = { type, amount, furni };
		if (!element) rule.push(saved);
		else if (rule.includes(element)) rule[rule.indexOf(element)] = saved;
		this.editing = { rule, element: saved };
		this.host.render();
		this.close();
	}

	private error(type: number, amount: number, furni?: HTMLElement) {
		if (type !== FURNI) return "";
		if (amount > MAX_FURNI) return this.window.dataset.tooMany!.replace("%amount%", String(MAX_FURNI));
		return !furni || "untradeable" in furni.dataset ? this.window.dataset.notAllowed! : "";
	}

	// ── Atalhos ────────────────────────────────────────────────────

	/** Sem `root`, procura só na segunda janela. */
	private one<T extends HTMLElement = HTMLElement>(selector: string, root: ParentNode = this.window) {
		return root.querySelector<T>(selector)!;
	}

	/** Sem `root`, procura nas duas janelas. */
	private all<T extends HTMLElement = HTMLElement>(selector: string, root: ParentNode = this.root) {
		return [...root.querySelectorAll<T>(selector)];
	}
}
