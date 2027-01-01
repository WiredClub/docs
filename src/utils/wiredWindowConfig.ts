// Prepara, durante o build, o que <WiredWindow /> precisa para desenhar uma
// janela (`sections`) e o que o navegador precisa para ela funcionar (`config`).

import {
	MAX_PICKED_FURNI,
	PICK_LISTS,
	WIRED_VARIABLES,
	WIRED_WINDOWS,
	type ChoiceOption,
	type NumberField,
	type OptionField,
	type ReferenceSection,
	type SectionOf,
	type SourceKey,
	type SourceSection,
	type VariableTarget,
	type When,
	type WiredSection,
	type WiredWindowDefinition,
} from "../data/wiredWindows";
import { optionText, t } from "./wiredTexts";
import type { SourceGroupConfig, WindowConfig } from "./wiredWindow";

/** `current`: nome da fonte que vem escolhida. */
export type SourceView = SourceSection & {
	current: string;
	/** A seção pode mostrar o botão "Habilitar escolha de mobis". */
	canPick: boolean;
};
export type ReferenceView = ReferenceSection & { current: string };
type Container = Extract<WiredSection, { sections: unknown }>;
interface Nested {
	sections: SectionView[];
}
/** Seção com outras dentro, como as configurações avançadas. */
export type ContainerOf<K extends Container["kind"]> = Omit<SectionOf<K>, "sections"> & Nested;
export type SectionView = (
	| Exclude<WiredSection, SourceSection | ReferenceSection | Container>
	| SourceView
	| ReferenceView
	| ContainerOf<"advanced">
	| ContainerOf<"group">
	| ContainerOf<"row">
	| ContainerOf<"capture">
	| ContainerOf<"operation">
	| ContainerOf<"trax">
) & {
	/** Como a seção começa, pelas condições dela. */
	starts?: { hidden: boolean; disabled: boolean };
	/** Opções de uma escolha única que começam desativadas. */
	blocked?: boolean[];
};

type Sources = Pick<SourceSection, "sources" | "initial">;

const keysOf = ({ sources }: Sources): SourceKey[] =>
	Array.isArray(sources) ? sources : Object.values(sources).flat();

/** Todas as seções, com as que ficam dentro de outras, na ordem em que aparecem na página. */
const flatten = (sections: WiredSection[]): WiredSection[] =>
	sections.flatMap((section) => ("sections" in section ? [section, ...flatten(section.sections)] : [section]));

export function buildWindow(classname: string) {
	const definition = WIRED_WINDOWS[classname];
	if (!definition) {
		throw new Error(`<WiredWindow />: não há janela descrita para "${classname}" em src/data/wired-windows/`);
	}
	const { kind, condition } = definition;
	return { ...prepare(definition), condition: condition && prepare({ kind, sections: condition }) };
}

function prepare(definition: WiredWindowDefinition) {
	const all = flatten([...definition.sections, ...(definition.element ?? [])]);
	const ofKind = <K extends WiredSection["kind"]>(kind: K) =>
		all.filter((section): section is SectionOf<K> => section.kind === kind);

	// Uma variável com tipo próprio não acompanha os botões da janela.
	const variable = ofKind("variable").find(({ own }) => !own);
	const references = ofKind("reference");
	const sources = ofKind("source");
	const confirm = ofKind("checks").find((section) => section.confirm)?.confirm;
	const target: VariableTarget = variable?.initial ?? definition.targets?.initial ?? "user";
	const inputs = ofKind("inputs")[0]?.inputs;
	const captureRows = ofKind("capture").length;
	const captures = captureRows + ofKind("variable").filter(({ own }) => own).length;

	const lists = [...sources, ...references].flatMap(keysOf).map((key) => PICK_LISTS[key]);
	const dualPicks = lists.includes(1) && lists.includes(2);
	// Com a seção "Selecionar Mobi [0/20]", a contagem fica nela e sai do nome da fonte.
	const showCount = dualPicks || !ofKind("picks").length;
	const groupsOf = (section: Sources) => sourceGroups(section, showCount);

	const config: WindowConfig = {
		target,
		requires: variable?.requires,
		variables: variable || references.length || captures ? WIRED_VARIABLES : undefined,
		captures,
		inputs: inputs && {
			paths: inputs,
			placeholder: t("wired.ui.input.select"),
			error: t("wired.ui.input.invalid_selection"),
		},
		selects: all.flatMap((section) => [
			...(section.kind === "select" ? [selectConfig(section)] : []),
			...(section.kind === "form" ? section.lists.map(selectConfig) : []),
			...(section.kind === "columns" ? [section.count, ...section.columns.flatMap(({ type, width }) => [type, width])].map(selectConfig) : []),
			...(section.kind === "reference" && section.unit ? [selectConfig(section.unit)] : []),
			...optionFields(section).flatMap((field) => (field.kind === "select" ? [selectConfig(field)] : [])),
		]),
		amounts: all.flatMap((section) => {
			if (section.kind !== "amount" && section.kind !== "slider") return [];
			const { min = 0, max, initial = 0, step = 1 } = section;
			return [{ min, max, initial, step }];
		}),
		numbers: all.flatMap(numberFields).map(({ min, max, initial, decimal }) => ({ min, max, initial, decimal })),
		references: references.map((section) => ({
			...groupsOf(section),
			target: section.target,
			value: section.value ?? 0,
			min: section.min ?? -2147483648,
			max: section.max ?? 2147483647,
			sameHolder: !!section.sameHolder,
			textWhen: conditions(section.textWhen),
		})),
		sources: sources.map((section) => ({ ...groupsOf(section), target: section.target })),
		confirm: confirm && { title: t(confirm.title), body: t(confirm.body) },
		dualPicks,
		texts: {
			error: t("wiredfurni.error.title"),
			invalid: t("wiredfurni.params.variables.reference_value.invalid"),
			number: t("wiredfurni.params.number_input.invalid"),
			between: t("wiredfurni.params.number_input.between"),
			ok: t("generic.ok"),
			cancel: t("cancel"),
			expand: t("wiredfurni.params.sources.expand"),
			collapse: t("wiredfurni.params.sources.collapse"),
			variableOrEmpty: t("wiredfurni.params.variables.reference_value.variable_or_empty"),
		},
		rowErrors: ofKind("row").length || captureRows
			? {
					row: t("wiredfurni.params.link.row_error"),
					keyLength: t("wiredfurni.error.link.key_length"),
					keySyntax: t("wiredfurni.error.variables.name_syntax"),
					keyRepeated: t("wiredfurni.error.variables.name_uniq"),
					variable: t("wiredfurni.error.link.invalid_capture_variable"),
					repeated: t("wiredfurni.error.link.destination_conflict"),
					nameLength: t("wiredfurni.error.placeholder.name_length"),
					nameSyntax: t("wiredfurni.error.placeholder.name_syntax"),
					nameReserved: t("wiredfurni.error.placeholder.reserved"),
				}
			: undefined,
	};

	const chosen = initialChoices(all, target);
	const holds = (when: When) =>
		conditions(when)!.some((condition) =>
			Object.entries(condition).every(([id, values]) => values.includes(chosen[id])),
		);
	const blocks = (option: ChoiceOption) =>
		typeof option !== "string" && "disabledWhen" in option && !!option.disabledWhen && holds(option.disabledWhen);
	const view = (section: WiredSection): SectionView => ({
		...sectionView(section),
		starts: {
			hidden: !!section.shownWhen && !holds(section.shownWhen),
			disabled: !!section.disabledWhen && holds(section.disabledWhen),
		},
	});
	const sectionView = (section: WiredSection): SectionView => {
		if (section.kind === "source") {
			return {
				...section,
				current: currentSource(groupsOf(section), section.target ?? target),
				canPick: dualPicks && keysOf(section).some((key) => PICK_LISTS[key]),
			};
		}
		if (section.kind === "reference") return { ...section, current: currentSource(groupsOf(section), section.target) };
		if ("sections" in section) return { ...section, sections: section.sections.map(view) } as SectionView;
		if (section.kind === "choice") return { ...section, blocked: section.options.map((option) => blocks(option)) };
		return section;
	};

	const { kind, hideName, link, targets, width, hotel, element } = definition;
	return {
		kind,
		hideName,
		link,
		targets,
		width,
		hotel,
		sections: definition.sections.map(view),
		element: element?.map(view),
		config,
	};
}

/** O que vem escolhido em cada seção com `id`, no formato das condições. */
function initialChoices(sections: WiredSection[], target: VariableTarget) {
	const choices: Record<string, string> = { windowTarget: target };
	for (const section of sections) {
		if (!section.id) continue;
		if (section.kind === "select") choices[section.id] = section.options[section.initial ?? (section.placeholder ? -1 : 0)]?.id ?? "";
		else if (section.kind === "choice") choices[section.id] = String(section.initial ?? 0);
		else if (section.kind === "source") choices[section.id] = section.target ?? target;
		else if (section.kind === "group") choices[section.id] = section.checked ? "on" : "off";
		else if (section.kind === "checks") choices[section.id] = section.checked?.length ? "on" : "off";
		else if (section.kind === "rules") choices[section.id] = "off";
		else choices[section.id] = choices[`${section.id}.created`] = choices[`${section.id}.text`] = "";
	}
	return choices;
}

/** Condições no formato que o navegador lê: basta uma da lista valer. */
export function conditions(when?: When) {
	if (!when) return undefined;
	return (Array.isArray(when) ? when : [when]).map((condition) =>
		Object.fromEntries(Object.entries(condition).map(([id, values]) => [id, values.map(String)])),
	);
}

/** Campos que ficam dentro das opções de uma seção, na ordem em que aparecem. */
function optionFields(section: WiredSection): OptionField[] {
	if (section.kind !== "choice" && section.kind !== "checks") return [];
	return section.options.flatMap((option) =>
		typeof option !== "string" && "field" in option && option.field ? [option.field] : [],
	);
}

function numberFields(section: WiredSection): NumberField[] {
	if (section.kind === "numbers" || section.kind === "select" || section.kind === "place") return section.fields ?? [];
	// Os campos x e y da grade.
	if (section.kind === "floor") return [{ min: -64, max: 64, initial: 0 }, { min: -64, max: 64, initial: 0 }];
	const inOptions = optionFields(section).flatMap((field) => (field.kind === "numbers" ? field.fields : []));
	if (section.kind !== "checks") return inOptions;
	return [
		...section.options.flatMap((option) => (typeof option !== "string" && "number" in option && option.number ? [option.number] : [])),
		...inOptions,
	];
}

function selectConfig({
	options,
	placeholder,
	initial = placeholder ? -1 : 0,
	advanced = [],
	notice,
}: Pick<SectionOf<"select">, "options"> & Partial<Pick<SectionOf<"select">, "placeholder" | "initial" | "advanced" | "notice">>) {
	const all = [...options, ...advanced];
	return {
		ids: all.map(({ id }) => id),
		texts: all.map(optionText),
		initial,
		placeholder: placeholder && t(placeholder),
		levels: all.some(({ level }) => level) ? all.map(({ level }) => level ?? { value: 0, from: 0 }) : undefined,
		notice: notice && { option: notice.option, title: t(notice.title), body: t(notice.body) },
	};
}

function sourceGroups({ sources, initial = {} }: Sources, showCount: boolean): SourceGroupConfig {
	const groups: Record<string, SourceKey[]> = Array.isArray(sources) ? { fixed: sources } : sources;
	const first: Record<string, SourceKey> = typeof initial === "string" ? { fixed: initial } : initial;
	return {
		groups: Object.fromEntries(
			Object.entries(groups).map(([group, keys]) => [group, keys.map((key) => sourceConfig(key, showCount))]),
		),
		initial: Object.fromEntries(Object.entries(first).map(([group, key]) => [group, groups[group].indexOf(key)])),
	};
}

function sourceConfig(key: SourceKey, showCount: boolean) {
	const picks = PICK_LISTS[key] ?? 0;
	const text = t(`wiredfurni.params.sources.${key}`);
	return { text: picks && showCount ? `${text} [0/${MAX_PICKED_FURNI}]` : text, picks };
}

function currentSource({ groups, initial }: SourceGroupConfig, target: VariableTarget) {
	const group = groups.fixed ? "fixed" : target;
	return groups[group][initial[group] ?? 0].text;
}
