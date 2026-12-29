#!/usr/bin/env node

// Baixa os textos oficiais do Habbo e guarda só os que aparecem nas janelas de
// Wired. O servidor do jogo não envia cabeçalhos CORS, então o navegador não
// consegue ler esse arquivo: os textos entram no site durante a compilação.

import { mkdirSync, writeFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const TEXTS_URL = "https://www.habbo.com.br/gamedata/external_flash_texts/1";
const OUTPUT_FILE = join(
	dirname(fileURLToPath(import.meta.url)),
	"..",
	"src",
	"data",
	"wired-texts.json",
);

const PREFIXES = ["wiredfurni.", "wiredcontracts."];
const HAND_ITEMS = [0, 2, 5, 7, 8, 9, 10, 27, 1126, 1127, 1128];
// Os efeitos que os Wireds de efeito de usuário oferecem.
const USER_EFFECTS = [1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 53, 64, 65, 89, 92, 162, 186, 196, 3, 17, 18];
const EXTRA_KEYS = [
	"cancel",
	"generic.ok",
	"inventory.filter.placement.floor",
	"inventory.filter.placement.wall",
	"wired.ui.input.add",
	"wired.ui.input.invalid_selection",
	"wired.ui.input.remove",
	"wired.ui.input.select",
	"wired.ui.input.title",
	"wired.ui.replacement",
	"wired.ui.window_id",
	...HAND_ITEMS.map((id) => `handitem${id}`),
	...USER_EFFECTS.map((id) => `fx_${id}`),
];

const response = await fetch(TEXTS_URL);
if (!response.ok) {
	console.error(`❌  O Habbo respondeu ${response.status} em ${TEXTS_URL}`);
	process.exit(1);
}

const all = {};
for (const line of (await response.text()).split(/\r?\n/)) {
	const separator = line.indexOf("=");
	if (separator < 1) continue;

	all[line.slice(0, separator)] = line.slice(separator + 1);
}

// Alguns textos só apontam para outro, como `${fx_12}` nos efeitos do Congelar Habbo.
const resolve = (text) => text.replace(/\$\{([^}]+)\}/g, (reference, key) => all[key] ?? reference);

const texts = {};
for (const [key, text] of Object.entries(all)) {
	if (PREFIXES.some((prefix) => key.startsWith(prefix)) || EXTRA_KEYS.includes(key)) texts[key] = resolve(text);
}

const sorted = Object.fromEntries(
	Object.entries(texts).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
);

if (!sorted["wiredfurni.title"]) {
	console.error("❌  O arquivo de textos veio sem as chaves das janelas de Wired.");
	process.exit(1);
}

mkdirSync(dirname(OUTPUT_FILE), { recursive: true });
writeFileSync(OUTPUT_FILE, `${JSON.stringify(sorted, null, "\t")}\n`, "utf8");
console.log(`✅  ${Object.keys(sorted).length} textos salvos em src/data/wired-texts.json`);
