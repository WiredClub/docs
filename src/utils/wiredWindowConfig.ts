// Prepara, durante o build, o que <WiredWindow /> precisa para desenhar uma
// janela (`sections`) e o que o navegador precisa para ela funcionar (`config`).

import {
	MAX_PICKED_FURNI,
	PICK_LISTS,
	WIRED_VARIABLES,
	WIRED_WINDOWS,
	type NumberField,
	type ReferenceSection,
	type SectionOf,
	type SourceKey,
	type SourceSection,
	type VariableTarget,
	type When,
	type WiredSection,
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
) & {
	/** Como a seção começa, pelas condições dela. */
	starts?: { hidden: boolean; disabled: boolean };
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
		throw new Error(`<WiredWindow />: não há janela descrita para "${classname}" em src/data/wiredWindows.ts`);
	}

	const all = flatten(definition.sections);
	const ofKind = <K extends WiredSection["kind"]>(kind: K) =>
		all.filter((section): section is SectionOf<K> => section.kind === kind);

	const variable = ofKind("variable")[0];
	const references = ofKind("reference");
	const sources = ofKind("source");
	const confirm = ofKind("checks").find((section) => section.confirm)?.confirm;
	const target: VariableTarget = variable?.initial ?? "user";

	const lists = [...sources, ...references].flatMap(keysOf).map((key) => PICK_LISTS[key]);
	const dualPicks = lists.includes(1) && lists.includes(2);
	// Com a seção "Selecionar Mobi [0/20]", a contagem fica nela e sai do nome da fonte.
	const showCount = dualPicks || !ofKind("picks").length;
	const groupsOf = (section: Sources) => sourceGroups(section, showCount);

	const config: WindowConfig = {
		target,
		requires: variable?.requires,
		variables: variable || references.length ? WIRED_VARIABLES : undefined,
		selects: ofKind("select").map(selectConfig),
		amounts: all.flatMap((section) => {
			if (section.kind !== "amount" && section.kind !== "slider") return [];
			const { min, initial } = section.kind === "amount" ? section : { min: 0, initial: 0 };
			return [{ min, max: section.max, initial, step: section.step ?? 1 }];
		}),
		numbers: all.flatMap(numberFields).map(({ min, max, initial }) => ({ min, max, initial })),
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
		rowErrors: ofKind("row").length
			? {
					row: t("wiredfurni.params.link.row_error"),
					keyLength: t("wiredfurni.error.link.key_length"),
					keySyntax: t("wiredfurni.error.variables.name_syntax"),
					keyRepeated: t("wiredfurni.error.variables.name_uniq"),
				}
			: undefined,
	};

	const chosen = initialChoices(all, target);
	const holds = (when: When) =>
		conditions(when)!.some((condition) =>
			Object.entries(condition).every(([id, values]) => values.includes(chosen[id])),
		);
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
		return section;
	};

	const { kind, link, width } = definition;
	return { kind, link, width, sections: definition.sections.map(view), config };
}

/** O que vem escolhido em cada seção com `id`, no formato das condições. */
function initialChoices(sections: WiredSection[], target: VariableTarget) {
	const choices: Record<string, string> = {};
	for (const section of sections) {
		if (!section.id) continue;
		if (section.kind === "select") choices[section.id] = section.options[section.initial ?? 0].id;
		else if (section.kind === "choice") choices[section.id] = String(section.initial ?? 0);
		else if (section.kind === "source") choices[section.id] = section.target ?? target;
		else if (section.kind === "group") choices[section.id] = "off";
		else if (section.kind === "checks") choices[section.id] = section.checked?.length ? "on" : "off";
		else choices[section.id] = "";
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

function numberFields(section: WiredSection): NumberField[] {
	if (section.kind === "numbers") return section.fields;
	if (section.kind !== "checks") return [];
	return section.options.flatMap((option) => (typeof option === "string" ? [] : [option.number]));
}

function selectConfig({ options, initial = 0, advanced = [], notice }: SectionOf<"select">) {
	const all = [...options, ...advanced];
	return {
		ids: all.map(({ id }) => id),
		texts: all.map(optionText),
		initial,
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
