// Tipos usados para descrever as janelas de Wired.

export type VariableTarget = "furni" | "user" | "global" | "context";

/** Chave de `wiredfurni.params.sources.*`, como `furni.0` ou `users.200`. */
export type SourceKey = string;

/**
 * O que está escolhido em outras seções, pelo `id` delas: a posição de uma escolha
 * única, o `id` da opção de uma lista, `on` ou `off` de uma caixa, o tipo de uma fonte,
 * `on` ou `off` de um contrato (se ele tem créditos)
 * ou, para uma variável, `value` (tem valor), `flag` (não tem) ou vazio (nenhuma).
 * Com `.created` depois do `id`, `on` ou `off` diz se ela foi criada pelo usuário e, com
 * `.text`, se o valor dela tem um texto associado.
 * `windowTarget` é o tipo escolhido nos botões do cabeçalho ou, sem eles, nos da variável.
 * Todas as seções citadas precisam valer. Em uma lista de condições, basta uma.
 */
export type Condition = Record<string, (string | number)[]>;
export type When = Condition | Condition[];

/** O que qualquer seção pode ter. */
interface SectionBase {
	/** Nome da seção nas condições das outras. */
	id?: string;
	shownWhen?: When;
	disabledWhen?: When;
	/** A seção tem a seta que abre e recolhe. Com `true`, ela vem recolhida. */
	folded?: boolean;
	/** A seção continua a de cima, sem a linha que separa as duas. */
	joined?: true;
}

/** Opção com texto oficial (`key`) ou com um texto que o jogo não traduz (`text`). */
export type WiredOption = {
	id: string;
	shownWhen?: When;
	/** Desenho que o jogo mostra abaixo da lista com esta opção escolhida. */
	image?: string;
	/**
	 * Quanto a opção vale e a partir de quanto ela é escolhida. O jogo usa isso quando
	 * a opção marcada deixa de existir na lista. Sem ele, vale a primeira que aparece.
	 */
	level?: { value: number; from: number };
} & ({ key: string; params?: Record<string, string | number> } | { text: string });

/**
 * `value`: a variável tem valor. `text`: o valor tem um texto associado.
 * `write`: o valor pode ser alterado. `remove`: a variável pode ser dada e removida.
 * `created`: criada pelo usuário. `optional`: nem todo mobi ou usuário tem a variável.
 */
export type VariableAccess = "value" | "text" | "write" | "remove" | "created" | "optional";

interface Sources {
	/** Uma lista fixa de fontes ou uma lista para cada tipo de variável. */
	sources: SourceKey[] | Partial<Record<VariableTarget, SourceKey[]>>;
	/** Fonte que vem escolhida, em cada tipo. Sem ela, vale a primeira da lista. */
	initial?: SourceKey | Partial<Record<VariableTarget, SourceKey>>;
}

export interface SourceSection extends SectionBase, Sources {
	kind: "source";
	title: string;
	/** A fonte fica logo abaixo do campo dela, sem mostrar o título. */
	untitled?: true;
	/** Tipo que vem escolhido, nas seções com os próprios botões de mobi e usuário. */
	target?: VariableTarget;
	/** O jogo deixa o lugar dos botões de tipo mesmo sem mostrar nenhum. */
	tall?: true;
}

/** Número que também pode vir de uma variável, escolhida no painel ao lado do campo. */
export interface ReferenceSection extends SectionBase, Sources {
	kind: "reference";
	/** Um título fixo ou um para cada situação. */
	title: string | { text: string; shownWhen: When }[];
	/** Tipo de variável que vem escolhido no painel. */
	target: VariableTarget;
	/** Tipos que o painel aceita, na ordem dos botões, quando não são os quatro. */
	targets?: VariableTarget[];
	/** O painel só aceita esse tipo, então não tem os botões de tipo nem as fontes. */
	onlyTarget?: true;
	/** O campo fica logo abaixo da caixa que o libera, sem título. */
	untitled?: true;
	value?: number;
	min?: number;
	max?: number;
	/** O painel tem a caixa "Usar o mesmo mobi ou usuário da variável de destino". */
	sameHolder?: true;
	/** Quando vale, o campo pede uma variável com texto e pode ficar vazio. */
	textWhen?: When;
	/** Lista de unidades ao lado do campo. */
	unit?: { options: WiredOption[]; initial?: number };
}

export interface NumberField {
	min: number;
	max: number;
	initial: number;
	/** Texto antes do campo. */
	key?: string;
	/** O campo aceita até duas casas decimais. */
	decimal?: true;
	/** Largura do campo, em px, quando não é a de sempre. */
	width?: number;
}

/** Campo dentro de uma opção. Ele só vale com a opção marcada. */
export type OptionField =
	| ({ kind: "select" } & Pick<SelectSection, "options" | "initial" | "placeholder">)
	/** `width` é a largura do campo, em px, quando ele não ocupa a linha toda. */
	| { kind: "text"; maxLength: number; tooltip?: string; title?: string; width?: number }
	/** Texto que o jogo só deixa copiar. */
	| { kind: "copy"; text: string }
	/**
	 * Um número ou os dois lados de um período. `width` é a largura de cada campo, em px.
	 * Com `stacked`, são campos separados, um por linha.
	 */
	| { kind: "numbers"; fields: NumberField[]; width?: number; stacked?: true }
	/** Texto com várias linhas. `allowed` são os caracteres que o campo aceita. */
	| { kind: "area"; placeholder: string; maxLength: number; height: number; allowed: string }
	/** Outras caixas de marcar. Com `clears`, elas são desmarcadas junto com a opção. */
	| { kind: "checks"; options: string[]; checked?: true; clears?: true };

interface OptionExtras {
	field?: OptionField;
	/** O campo fica ao lado da opção, e não abaixo dela. */
	beside?: true;
	/** Explicação que o jogo mostra abaixo da opção. */
	note?: string;
	/** A explicação aparece apagada mesmo com a opção marcada. */
	faintNote?: true;
}

/** Caixa de marcar. O campo de `number` só vale com ela marcada. */
export type CheckOption =
	| string
	/** Com `locked`, a caixa fica desativada, porque depende de algo que só existe no jogo. */
	| ({ key: string; number?: NumberField; icon?: undefined; locked?: true } & OptionExtras)
	/** Desenho sem texto. `label` descreve o desenho para leitores de tela. */
	| { icon: string; label: string; key?: undefined };

/** Opção de escolha única: um texto oficial, um desenho (`icon`) ou os dois. */
export type ChoiceOption =
	| string
	/** Com `wide`, a opção ocupa a linha toda. */
	| ({ key: string; icon?: string; label?: undefined; wide?: true; disabledWhen?: When } & OptionExtras)
	/** Texto que o jogo não traduz, como ">". */
	| { text: string; label: string }
	/** Desenho sem texto. `label` descreve o desenho para leitores de tela. */
	| { icon: string; key?: undefined; label: string };

export interface ChoiceGroup {
	options: ChoiceOption[];
	/** Posição da opção que vem marcada. */
	initial?: number;
	columns?: 2 | 4 | 6;
}

export type WiredSection = SectionBase & (
	| {
			kind: "variable";
			/** Dentro de outra seção, o campo pode não ter título. */
			title?: string;
			targets: VariableTarget[];
			initial: VariableTarget;
			/** O que a variável precisa ter. As que não têm aparecem apagadas. */
			requires?: VariableAccess;
			/** O tipo dela não muda com os botões do cabeçalho da janela. */
			own?: true;
			/** Erro que o jogo mostra ao salvar sem uma variável escolhida. */
			error?: string;
			/** Caixas de marcar logo abaixo do campo, na mesma seção. */
			checks?: string[];
	  }
	| {
			kind: "select";
			title: string;
			options: WiredOption[];
			/** Posição da opção que vem escolhida. */
			initial?: number;
			/** Texto do campo quando nenhuma opção vem escolhida. */
			placeholder?: string;
			/** Opções que só aparecem depois de "... mostrar avançado". */
			advanced?: WiredOption[];
			/** Aviso abaixo da lista. */
			warning?: { text: string; shownWhen: When };
			/** Janela que o jogo abre na primeira vez que uma opção é escolhida. */
			notice?: { option: string; title: string; body: string };
			/** Caixas de marcar logo abaixo da lista, na mesma seção. */
			checks?: string[];
			/** Campos de número logo abaixo da lista, na mesma seção. */
			fields?: NumberField[];
			/** Botão que copia algo do avatar. */
			copy?: string;
			/** O título fica ao lado da lista, e não acima dela. */
			beside?: true;
			/** O título não fica em negrito. */
			plain?: true;
			/** A lista fica logo abaixo de outro campo, sem mostrar o título. */
			untitled?: true;
	  }
	/** Escolha única. */
	| ({
			kind: "choice";
			title: string;
			/** Fundo mais escuro, igual ao das fontes. */
			shaded?: true;
	  } & ChoiceGroup)
	/** Número com campo e barra deslizante. `step` é quanto cada passo da barra vale. */
	| { kind: "amount"; title: string; min: number; max: number; initial: number; step?: number }
	/** Barra deslizante sem campo. Sem `min` e `initial`, ela começa em 0. */
	| {
			kind: "slider";
			title?: string;
			/** Texto que mostra o número escolhido, como "%minutes% minutos". */
			value: string;
			directions?: ChoiceOption[];
			min?: number;
			max: number;
			initial?: number;
			step?: number;
	  }
	/** Campos de número, um por linha. As caixas logo abaixo deles vêm marcadas. */
	| { kind: "numbers"; title?: string; fields: NumberField[]; checks?: string[] }
	/** Cores para escolher, na ordem do jogo. */
	| { kind: "palette"; title: string; colors: { name: string; hex: string; shownWhen?: When }[] }
	/**
	 * "Informações de uso". `link` é o texto sublinhado que algumas mostram abaixo.
	 * Com `fixed`, a seção não tem a seta que abre e recolhe. Com `warning`, ela vira o
	 * "Alerta de uso", em vermelho.
	 */
	| { kind: "info"; text: string; link?: string; fixed?: true; warning?: true }
	/** Campo de texto. */
	| {
			kind: "text";
			title: string;
			/** Explicação acima do campo. */
			hint?: string;
			tooltip?: string;
			placeholder?: string;
			/** Texto que já vem no campo. */
			value?: string;
			maxLength: number;
			/** O campo só aceita letras minúsculas, números e sublinhados. */
			identifier?: true;
			/** O campo não pode ficar vazio com outro preenchido. `with` é o `id` desse outro e `error`, o aviso do jogo. */
			required?: { with: string; error: string };
			/** Campo com várias linhas. `editor` é o botão que abre o editor de mensagens. */
			multiline?: { height: number; editor?: true };
			/** Caixa que mostra o campo quando está marcada. */
			reveal?: string;
			/** Escolha única e caixas de marcar logo abaixo do campo, na mesma seção. */
			choice?: ChoiceGroup;
			checks?: string[];
			/** As caixas abaixo do campo vêm marcadas. */
			checked?: true;
	  }
	/**
	 * Nome de um espaço (`$`) ou de uma captura (`#`), com a prévia de como ele entra no
	 * texto. Sem `mark`, é o nome de uma variável. Em uma janela que escolhe variável, o
	 * campo vazio recebe o nome dela. `follows` é a lista que faz esse papel.
	 */
	| { kind: "name"; title: string; mark?: "$" | "#"; follows?: string }
	/** Campos de texto com o nome ao lado e, abaixo deles, listas lado a lado. */
	| {
			kind: "form";
			title: string;
			fields: { key: string; maxLength: number; error?: string }[];
			lists: ListField[];
	  }
	/** Colunas de uma tabela: quantas são e, em cada uma, o tipo, o nome e a largura. */
	| { kind: "columns"; title: string; count: ListField; columns: { type: List; name: string; width: List }[] }
	/** Nome que cada variável da pilha mostra. `variables` são exemplos. */
	| { kind: "labels"; title: string; text: string; action: string; variables: string[] }
	/** Posição no quarto, em pares de números. O nome de cada par fica no primeiro campo dele. */
	| { kind: "place"; title: string; text: string; fields: NumberField[] }
	/** Texto que o jogo só mostra. */
	| { kind: "display"; title: string; text: string; params: Record<string, string | number> }
	/** Prévia da experiência de alguns níveis. `mode` é a escolha com o modo de progressão. */
	| { kind: "levels"; title: string; mode: string; levels: number[] }
	/** Chave de API, com os botões que criam, limpam e copiam. */
	| { kind: "key"; title: string }
	/** Prévia do visual do avatar, com o botão que copia. */
	| { kind: "avatar"; title: string; copy: string }
	| {
			kind: "checks";
			/** Dentro de outra seção, as caixas podem não ter título. */
			title?: string;
			options: CheckOption[];
			columns?: 2 | 3 | 4;
			/** Caixas que vêm marcadas. */
			checked?: string[];
			/** Explicação acima das caixas. */
			hint?: string;
			/** Botão abaixo das caixas. No jogo, ele age sobre o quarto. */
			action?: string;
			/** O jogo deixa um espaço a mais abaixo das caixas e entre as que têm um campo. */
			spaced?: true;
			/** As caixas ficam mais afastadas, e a lista ao lado de uma ocupa o resto da linha. */
			loose?: true;
			/** Aviso que o jogo mostra ao marcar uma das caixas. */
			confirm?: { title: string; body: string };
	  }
	/** "Selecionar Mobi [0/20]", com a instrução de como escolher. */
	| { kind: "picks" }
	| { kind: "delay" }
	/** Entradas de interface, até 10. Cada uma é o nome completo, como `keyboard.key_up`. */
	| { kind: "inputs"; inputs: string[] }
	/** "Seleção de Área", com os botões de marcar e limpar. */
	| { kind: "area" }
	/** Grade onde se desenha a vizinhança. */
	| { kind: "floor" }
	/**
	 * O que um contrato pede ou entrega. `rule` é o nome de cada quadro e, com `several`, o
	 * jogo deixa criar até três.
	 */
	| { kind: "rules"; title: string; rule: string; several?: true }
	/** Tabela de mobis com busca. `furni` são exemplos. */
	| { kind: "furni"; title: string; furni: ExampleFurni[] }
	/**
	 * "Editor de Janelas", com a prévia da janela que os jogadores veem. `second` diz se ela
	 * sempre tem o segundo botão ou se ele pode ser adicionado e removido.
	 */
	| { kind: "editor"; look: "notification" | "warning" | "confirmation"; second?: "always" | "optional" }
	/** "Editor de Janelas" do teclado, com as teclas que os jogadores podem usar. */
	| { kind: "keyboard" }
	/** Identificador, título e opções de uma janela de cena. */
	| { kind: "scene" }
	/** Até três condições, cada uma com a própria janela. `empty` é o texto sem nenhuma. */
	| { kind: "conditions"; title: string; empty: string }
	/**
	 * Fontes e outras seções escondidas atrás de "Mostrar configurações avançadas". Com
	 * `split`, uma linha separa esse link da seção de cima.
	 */
	| { kind: "advanced"; split?: true; sections: WiredSection[] }
	/**
	 * Outras seções dentro de uma que abre e recolhe. `check` é a caixa que libera todas elas,
	 * e `checked` diz que ela vem marcada. Com `plain`, elas não têm a linha que as separa. Com
	 * `fixed`, a seção não tem a seta que abre e recolhe. `hint` é a explicação acima delas.
	 */
	| { kind: "group"; title: string; hint?: string; check?: string; checked?: true; plain?: true; fixed?: true; sections: WiredSection[] }
	/** Operação e, ao lado dela, o número ou a variável que ela usa. */
	| { kind: "operation"; sections: [SelectSection, ReferenceSection] }
	/**
	 * Cartucho Trax e a amostra dele. `source` é a escolha que volta para a primeira opção,
	 * "O cartucho Trax configurado", ao usar uma das amostras.
	 */
	| { kind: "trax"; source: string; sections: [ReferenceSection] }
	/** Linha de um dataframe: a chave, o tipo do valor e o valor. */
	| { kind: "row"; number: number; sections: [SelectSection, ReferenceSection] }
	/** Linha de um dataframe recebido: a chave e o destino do valor. */
	| { kind: "capture"; number: number; sections: [SelectSection] }
	| ReferenceSection
	| SourceSection
);
type SelectSection = Extract<WiredSection, { kind: "select" }>;
/** Lista que faz parte de uma seção com outros campos. */
type List = Pick<SelectSection, "options" | "initial">;
export type ListField = List & { title: string };

/** Dados de um tipo de seção, como `SectionOf<"choice">`. */
export type SectionOf<K extends WiredSection["kind"]> = Extract<WiredSection, { kind: K }>;

/** Mobi de exemplo, com os dados oficiais dele. */
export interface ExampleFurni {
	name: string;
	classname: string;
	revision: number;
	/** Mobi de parede. */
	wall?: true;
	/** Mobi que não pode ser negociado, então o contrato não aceita. */
	untradeable?: true;
}

export interface WiredWindowDefinition {
	/** Primeira linha do título da janela, como aparece no jogo. */
	kind: string;
	/** Moldura azul do hotel, como nos Contratos e nas Interfaces: `kind` é o título todo e os temas não valem. */
	hotel?: true;
	/** Seções da segunda janela, que o botão + de um contrato abre. */
	element?: WiredSection[];
	/** Seções da janela que edita cada condição. */
	condition?: WiredSection[];
	/** O nome oficial não separa o tipo, então o jogo mostra tudo na primeira linha, que é `kind`. */
	hideName?: true;
	/** Link que algumas janelas mostram abaixo do nome do Wired. */
	link?: string;
	/** Botões de tipo ao lado do nome do Wired, com o que vem escolhido. */
	targets?: { options: VariableTarget[]; initial: VariableTarget };
	/** Largura em px, nas janelas que o jogo mostra mais largas. */
	width?: number;
	sections: WiredSection[];
}
