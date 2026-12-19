import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { docsLoader } from '@astrojs/starlight/loaders';
import { docsSchema } from '@astrojs/starlight/schema';
import { seoSchema } from 'starlight-seo/schema';

const BasicInfoboxSchema = z.object({
	hide: z.boolean().default(false).describe("Oculta a infobox, mesmo que os campos sejam preenchidos"),
	title: z.string().describe("Título da infobox, geralmente o nome do item ou tema destacado"),
	image: z.union([
		z.string(),
		z.array(z.string()),
	]).optional().describe("URL ou caminho da imagem a ser exibida na infobox, se aplicável"),
})

const FurniInfoboxBaseSchema = BasicInfoboxSchema.extend({
	revision: z.int(),
	classname: z.string(),
	name: z.string().describe("Nome oficial do mobi"),
	description: z
		.string()
		.optional()
		.describe("Descrição conforme o furnidata"),
	product_name: z.string().optional().describe("Nome oficial do mobi no catálogo"),
	image_direction: z.union([0, 1, 2, 3, 4, 5, 6, 7].map(x => z.literal(x))).default(0).describe("Direção da imagem, se aplicável (0-7)"),
	image_not_animated: z.boolean().default(false).describe("Indica se o mobi não possui animação, mesmo que seja animado por padrão"),
	image_animated_state: z.int().default(100).describe("Estado do mobi quando animado, se aplicável (geralmente 0 para estático e 100 para animado)"),
	icon: z.string().optional().describe("URL ou caminho do ícone a ser exibido na infobox, se aplicável"),
	availability: z
		.enum(["No catálogo", "No Clube do Arquiteto", "No catálogo e CA", "Eventos oficiais", "Apenas staff"])
		.optional()
		.describe("Onde o mobi pode ser obtido"),
	price: z.union([
		z.number(),
		z.object({
			credits: z.number().nonnegative().describe("Quantidade de créditos"),
			diamonds: z.number().nonnegative().optional().describe("Quantidade adicional de diamantes"),
		}),
	]).optional().describe("Preço em créditos, ou objeto com credits e diamonds para preços com diamantes"),
	release_date: z
		.date()
		.optional()
		.describe("Data de lançamento, com o dia sendo ignorado na exibição"),
});

const WiredInfoboxBaseSchema = FurniInfoboxBaseSchema.extend({
	requires_bot: z
		.boolean()
		.default(false)
		.describe("O Wired precisa de um usuário para ser configurado"),
	requires_furni: z
		.boolean()
		.default(false)
		.describe("O Wired precisa de um mobi selecionado para ser configurado"),
	requires_antena: z
		.boolean()
		.default(false)
		.describe("O Wired precisa de uma antena selecionada para ser configurado"),
	requires_contract: z
		.boolean()
		.default(false)
		.describe("O Wired precisa de um contrato selecionado para ser configurado"),
	requires_chest: z
		.boolean()
		.default(false)
		.describe("O Wired precisa de um baú selecionado para ser configurado"),
	execution_limit: z
		.number()
		.default(100)
		.describe("Limite de execuções que o Wired pode ser executado por tick (0.5 segundos)"),
	execution_limit_per_user: z
		.number()
		.default(100)
		.describe("Limite de execuções que o Wired pode ser executado por usuário por tick (0.5 segundos)"),
});

const TriggerInfoboxBaseSchema = WiredInfoboxBaseSchema.extend({
	type: z.literal("Ativador").describe("Tipo do Wired: Ativador"),
	additional_sources: z
		.array(
			z.enum([
				"Bots especificados pelo nome",
				"Habbo especificado pelo nome",
				"Usuário alcançado",
				"Usuário clicado",
				"Usuário acionador",
				"Item de ativação",
			])
		).optional().describe("Fontes adicionais que podem ser usados por Efeitos ao acionar este Wired"),
});

const EffectInfoboxBaseSchema = WiredInfoboxBaseSchema.extend({
	type: z.literal("Efeito").describe("Tipo do Wired: Efeito"),
	negative_version: z.object({
		name: z.string().describe("Nome da condição negativa, para exibição"),
		description: z.string().optional().describe("Descrição da condição negativa, para exibição"),
		revision: z.int().describe("Revisão da condição negativa, para diferenciação técnica"),
		classname: z.string().describe("Classname da condição negativa, para diferenciação técnica"),
	}).optional().describe("Informações adicionais para a versão negativa da condição, se aplicável"),
});

const ConditionInfoboxBaseSchema = WiredInfoboxBaseSchema.extend({
	type: z.literal("Condição").describe("Tipo do Wired: Condição"),
	negative_version: z.object({
		name: z.string().describe("Nome da condição negativa, para exibição"),
		description: z.string().optional().describe("Descrição da condição negativa, para exibição"),
		revision: z.int().describe("Revisão da condição negativa, para diferenciação técnica"),
		classname: z.string().describe("Classname da condição negativa, para diferenciação técnica"),
	}).optional().describe("Informações adicionais para a versão negativa da condição, se aplicável"),
});

const AddOnInfoboxBaseSchema = WiredInfoboxBaseSchema.extend({
	type: z.literal("Extra").describe("Tipo do Wired: Extra"),
});

const SelectorInfoboxBaseSchema = WiredInfoboxBaseSchema.extend({
	type: z.literal("Seletor").describe("Tipo do Wired: Seletor"),
});
const FilterSelectorInfoboxBaseSchema = WiredInfoboxBaseSchema.extend({
	type: z.literal("Filtro de Seletor").describe("Tipo do Wired: Filtro de Seletor"),
});

const VariableInfoboxBaseSchema = WiredInfoboxBaseSchema.extend({
	type: z.literal("Variável").describe("Tipo do Wired: Variável"),
});

const VariableAddonInfoboxBaseSchema = WiredInfoboxBaseSchema.extend({
	type: z.literal("Extra de Variável").describe("Tipo do Wired: Extra de Variável"),
});

const LeaderboardInfoboxBaseSchema = WiredInfoboxBaseSchema.extend({
	type: z.literal("Tabela de Classificação").describe("Tipo do Wired: Tabela de Classificação"),
	additional_sources: z.array(z.string()).optional(),
});

const ContractInfoboxBaseSchema = WiredInfoboxBaseSchema.extend({
	type: z.literal("Contrato").describe("Tipo do Wired: Contrato"),
});

const StorageInfoboxBaseSchema = WiredInfoboxBaseSchema.extend({
	type: z.literal("Baú").describe("Tipo do Wired: Baú"),
});

const UtilityInfoboxBaseSchema = WiredInfoboxBaseSchema.extend({
	type: z.literal("Utilitário").describe("Tipo do Wired: Utilitário"),
});

const InterfaceInfoboxBaseSchema = WiredInfoboxBaseSchema.extend({
	type: z.literal("Interface").describe("Tipo do Wired: Interface"),
});

const ConfiguratorInfoboxBaseSchema = WiredInfoboxBaseSchema.extend({
	type: z.literal("Configurador").describe("Tipo do Wired: Configurador"),
});

export const WiredInfoboxSchema = z.discriminatedUnion("type", [
	TriggerInfoboxBaseSchema,
	EffectInfoboxBaseSchema,
	ConditionInfoboxBaseSchema,
	AddOnInfoboxBaseSchema,
	SelectorInfoboxBaseSchema,
	FilterSelectorInfoboxBaseSchema,
	VariableInfoboxBaseSchema,
	VariableAddonInfoboxBaseSchema,
	LeaderboardInfoboxBaseSchema,
	ContractInfoboxBaseSchema,
	StorageInfoboxBaseSchema,
	UtilityInfoboxBaseSchema,
	InterfaceInfoboxBaseSchema,
	ConfiguratorInfoboxBaseSchema,
]).describe("Esquema para infoboxes de Wired, com campos específicos para cada tipo");

const CompleteInfoboxSchema = z.union([
	WiredInfoboxSchema,
	BasicInfoboxSchema.strict(),
])
	.describe("Esquema completo para infoboxes, incluindo campos básicos e específicos para Wired");

export type BasicInfobox = z.infer<typeof BasicInfoboxSchema>;
export type WiredInfoboxBase = z.infer<typeof WiredInfoboxBaseSchema>;
export type TriggerInfobox = z.infer<typeof TriggerInfoboxBaseSchema>;
export type EffectInfobox = z.infer<typeof EffectInfoboxBaseSchema>;
export type ConditionInfobox = z.infer<typeof ConditionInfoboxBaseSchema>;
export type AddonInfobox = z.infer<typeof AddOnInfoboxBaseSchema>;
export type StorageInfobox = z.infer<typeof StorageInfoboxBaseSchema>;
export type WiredInfobox = z.infer<typeof WiredInfoboxSchema>;
export type WiredInfoboxType = WiredInfobox["type"];
export type CompleteInfobox = z.infer<typeof CompleteInfoboxSchema>;

export const collections = {
	docs: defineCollection({
		loader: docsLoader(), schema: docsSchema({
			extend: z.object({
				seo: seoSchema.optional(),
				infobox: CompleteInfoboxSchema.optional().describe("Infobox personalizada para destacar informações-chave do documento"),
			})
		})
	}),
};
