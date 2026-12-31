/** Espaço entre as duas janelas e entre a que abre e a borda da tela. */
const GAP = 10;

/** Coloca uma janela ao lado de outra. Sem espaço na tela, ela fica por cima. */
export function placeBeside(popup: HTMLElement, window: HTMLElement) {
	const room = document.documentElement.clientWidth - popup.offsetWidth - GAP;
	const left = Math.max(GAP, Math.min(window.getBoundingClientRect().right + GAP, room));
	popup.style.left = `${left - popup.offsetParent!.getBoundingClientRect().left}px`;
}
