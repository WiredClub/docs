// Tipos de coluna do Placar, com o nome e a largura que cada um traz.
//
// O jogo não traduz os nomes iniciais. A largura é a posição na lista: Pequeno,
// Médio, Grande e Extra grande.

export const COLUMN_TYPES: Record<string, { name: string; width: number }> = {
	username: { name: "Username", width: 3 },
	value: { name: "Value", width: 0 },
	text_connection: { name: "Text", width: 2 },
	last_update: { name: "Last update", width: 1 },
	creation: { name: "Creation", width: 1 },
	level: { name: "Level", width: 0 },
};

/** Tipos que dependem de outro Extra na pilha. O jogo marca os dois com um asterisco. */
export const DEPENDENT_COLUMNS = ["text_connection", "level"];

/** Tipo de uma coluna nova: o primeiro que as colunas antes dela não usam. */
export const nextColumn = (used: string[]) =>
	Object.keys(COLUMN_TYPES).find((type) => type !== "username" && !used.includes(type)) ?? "last_update";
