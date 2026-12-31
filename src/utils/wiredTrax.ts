// O cartucho escolhido no Reproduzir Som Trax e os botões das amostras dele.

import { placeBeside } from "./wiredPopup";

/** O que esta parte usa da janela onde ela está. */
interface Host {
	/** Coloca a amostra no campo. */
	use(sample: string): void;
	/** Fecha a lista de cartuchos e devolve o foco para o botão que a abre. */
	close(): void;
}

export class WiredTrax {
	constructor(
		private section: HTMLElement,
		private host: Host,
	) {}

	reset() {
		this.choose(this.one("[data-trax]"));
	}

	/** Trata o clique, se ele for em algo desta parte. */
	click(button: HTMLElement) {
		const { dataset } = button;
		if (dataset.sample) this.listen(dataset.sample);
		else if ("sampleUse" in dataset) this.host.use(this.one("[data-sample][aria-pressed='true']").dataset.sample!);
		else if (dataset.trax) {
			this.choose(button);
			this.host.close();
		} else if ("traxClose" in dataset) this.host.close();
		else return false;
		return true;
	}

	/** A lista abre ao lado da janela. */
	place(popup: HTMLElement) {
		placeBeside(popup, this.section.parentElement!);
	}

	/** Troca o cartucho. A amostra ouvida antes deixa de valer. */
	private choose(pack: HTMLElement) {
		for (const option of this.all("[data-trax]")) option.setAttribute("aria-selected", String(option === pack));
		const icon = this.one<HTMLImageElement>("[data-trax-icon]");
		icon.src = this.one<HTMLImageElement>("img", pack).src;
		icon.alt = pack.textContent!.trim();
		this.section.style.setProperty("--ww-pack", pack.dataset.trax!);
		this.listen();
	}

	private listen(sample?: string) {
		for (const button of this.all("[data-sample]")) button.setAttribute("aria-pressed", String(button.dataset.sample === sample));
		this.one<HTMLButtonElement>("[data-sample-use]").disabled = !sample;
	}

	private one<T extends HTMLElement = HTMLElement>(selector: string, root: ParentNode = this.section) {
		return root.querySelector<T>(selector)!;
	}

	private all(selector: string) {
		return [...this.section.querySelectorAll<HTMLElement>(selector)];
	}
}
