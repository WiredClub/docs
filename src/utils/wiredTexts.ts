import type { WiredOption } from "../data/wiredWindows";
import texts from "../data/wired-texts.json";

/** Texto oficial do jogo para uma chave de `wired-texts.json`. `params` preenche os `%nomes%` dele. */
export function t(key: string, params: Record<string, string | number> = {}): string {
	const text = (texts as Record<string, string>)[key];
	if (text === undefined) {
		throw new Error(`<WiredWindow />: o texto "${key}" não existe em src/data/wired-texts.json`);
	}
	return text.replace(/%(\w+)%/g, (mark, name) => String(params[name] ?? mark)).replaceAll("\\n", "\n");
}

export const optionText = (option: WiredOption) => ("text" in option ? option.text : t(option.key, option.params));
