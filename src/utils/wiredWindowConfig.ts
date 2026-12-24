// Prepara, durante o build, o que <WiredWindow /> precisa para desenhar uma
// janela (`sections`) e o que o navegador precisa para ela funcionar (`config`).

import {
	MAX_PICKED_FURNI,
	PICKED_SOURCES,
	WIRED_VARIABLES,
	WIRED_WINDOWS,
	type SectionOf,
	type SourceKey,
	type SourceSection,
	type VariableTarget,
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
export type ReferenceView = SectionOf<"reference"> & { current: string };
export type AdvancedView = { kind: "advanced"; sections: SourceView[] };
export type SectionView =
	| Exclude<WiredSection, { kind: "source" | "reference" | "advanced" }>
	| SourceView
	| ReferenceView
	| AdvancedView;

type Sources = Pick<SourceSection, "sources" | "initial">;

const keysOf = ({ sources }: Sources): SourceKey[] =>
	Array.isArray(sources) ? sources : Object.values(sources).flat();

export function buildWindow(classname: string) {
	const definition = WIRED_WINDOWS[classname];
	if (!definition) {
		throw new Error(`<WiredWindow />: não há janela descrita para "${classname}" em src/data/wiredWindows.ts`);
	}

	const variable = ofKind(definition, "variable")[0];
	const reference = ofKind(definition, "reference")[0];
	const confirm = ofKind(definition, "checks").find((section) => section.confirm)?.confirm;
	const sources = definition.sections.flatMap((section) =>
		section.kind === "source" ? [section] : section.kind === "advanced" ? section.sections : [],
	);
	const target: VariableTarget = variable?.initial ?? "user";

	const usedSources = [...sources, ...(reference ? [reference] : [])].flatMap(keysOf);
	const dualPicks = PICKED_SOURCES.every((key) => usedSources.includes(key));
	// Com a seção "Selecionar Mobi [0/20]", a contagem fica nela e sai do nome da fonte.
	const showCount = dualPicks || !ofKind(definition, "picks").length;
	const groupsOf = (section: Sources) => sourceGroups(section, showCount);

	const config: WindowConfig = {
		target,
		requires: variable?.requires,
		variables: variable || reference ? WIRED_VARIABLES : undefined,
		selects: ofKind(definition, "select").map(selectConfig),
		amounts: definition.sections.flatMap((section) => {
			if (section.kind !== "amount" && section.kind !== "slider") return [];
			const { min, initial } = section.kind === "amount" ? section : { min: 0, initial: 0 };
			return [{ min, max: section.max, initial, step: section.step ?? 1 }];
		}),
		reference: reference && { ...groupsOf(reference), target: reference.initial },
		sources: sources.map(groupsOf),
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
		},
	};

	const sourceView = (section: SourceSection): SourceView => ({
		...section,
		current: currentSource(groupsOf(section), target),
		canPick: dualPicks && keysOf(section).some((key) => PICKED_SOURCES.includes(key)),
	});
	const sections = definition.sections.map((section): SectionView => {
		if (section.kind === "source") return sourceView(section);
		if (section.kind === "advanced") return { ...section, sections: section.sections.map(sourceView) };
		if (section.kind === "reference") return { ...section, current: currentSource(groupsOf(section), section.initial) };
		return section;
	});

	const { kind, link, width } = definition;
	return { kind, link, width, sections, config };
}

function ofKind<K extends WiredSection["kind"]>({ sections }: WiredWindowDefinition, kind: K) {
	return sections.filter((section): section is SectionOf<K> => section.kind === kind);
}

function selectConfig({ options, initial = 0, advanced = [], withoutOperand = [] }: SectionOf<"select">) {
	const all = [...options, ...advanced];
	return {
		texts: all.map(optionText),
		initial,
		withoutOperand: withoutOperand.map((id) => all.findIndex((option) => option.id === id)),
	};
}

function sourceGroups({ sources, initial }: Sources, showCount: boolean): SourceGroupConfig {
	const groups: Record<string, SourceKey[]> = Array.isArray(sources) ? { fixed: sources } : sources;
	return {
		groups: Object.fromEntries(
			Object.entries(groups).map(([group, keys]) => [group, keys.map((key) => sourceConfig(key, showCount))]),
		),
		initial: initial && groups.fixed ? groups.fixed.indexOf(initial) : 0,
	};
}

function sourceConfig(key: SourceKey, showCount: boolean) {
	const picks = (PICKED_SOURCES.indexOf(key) + 1) as 0 | 1 | 2;
	const text = t(`wiredfurni.params.sources.${key}`);
	return { text: picks && showCount ? `${text} [0/${MAX_PICKED_FURNI}]` : text, picks };
}

const currentSource = ({ groups, initial }: SourceGroupConfig, target: VariableTarget) =>
	(groups.fixed ?? groups[target])[initial].text;
