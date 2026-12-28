// Lista de variáveis que as janelas mostram.
//
// Conferida no jogo em 23/12/2026, na ordem em que as listas aparecem.
// `wired_club` é um exemplo de variável criada pelo usuário. As inteligentes
// (`~`) só aparecem no jogo quando o mobi correspondente está no quarto.

import type { VariableAccess, VariableTarget } from "./types";

export interface WiredVariable {
	/** Nome mostrado na lista. Dentro de um grupo, é só o final do nome completo. */
	name: string;
	access: VariableAccess[];
	children?: WiredVariable[];
}

type Child = string | WiredVariable;

const variable =
	(...access: VariableAccess[]) =>
	(name: string, children?: Child[]): WiredVariable => ({
		name,
		access,
		children: children?.map((child) => (typeof child === "string" ? { name: child, access } : child)),
	});

/** A variável pode não existir no mobi, no usuário ou na execução. As outras existem sempre. */
const optional = (item: WiredVariable): WiredVariable => ({
	...item,
	access: [...item.access, "optional"],
	children: item.children?.map(optional),
});

const created = variable("created", "value", "write", "remove", "optional");
const readOnly = variable("value");
const writable = variable("value", "write");
/** Sem valor: a variável só existe ou não. */
const flag = variable("optional");
const removableFlag = variable("remove", "optional");
/** O valor tem um texto associado. */
const labelled = variable("value", "text");
const writableLabelled = variable("value", "text", "write");

export const WIRED_VARIABLES: Record<VariableTarget, WiredVariable[]> = {
	furni: [
		created("wired_club"),
		optional(readOnly("~area_hide", [
			removableFlag("hiding_wallitems"),
			removableFlag("inverted"),
			removableFlag("is_invisible_furni"),
			writable("length"),
			writable("root_x"),
			writable("root_y"),
			writable("width"),
		])),
		optional(readOnly("~chest", [
			"available_amount",
			"capacity",
			flag("is_auto_lock"),
			flag("is_donatable"),
			flag("is_open"),
			flag("locked"),
		])),
		optional(readOnly("~clock", [flag("is_game_aware"), writable("pulse_count"), labelled("state")])),
		readOnly("~walk_helper", [removableFlag("is_multi_walk")]),
		readOnly("@id"),
		readOnly("@class_id"),
		readOnly("@height"),
		writable("@state"),
		writable("@position", ["x", "y"]),
		writable("@rotation"),
		writable("@altitude"),
		flag("@is_invisible"),
		writableLabelled("@occupation"),
		labelled("@type"),
		flag("@is_stackable"),
		flag("@can_stand_on"),
		flag("@can_sit_on"),
		flag("@can_lay_on"),
		readOnly("@dimensions", ["x", "y"]),
		readOnly("@owner_id"),
		optional(writable("@wallitem_offset")),
		optional(readOnly("@projectile", [
			readOnly("animation", [
				"tiles_travelled",
				"user_collisions",
				"furni_collisions",
				readOnly("position", ["x", "y", "altitude"]),
				flag("is_travelling"),
			]),
		])),
	],
	user: [
		created("wired_club"),
		readOnly("@index"),
		labelled("@type"),
		labelled("@gender"),
		readOnly("@level"),
		readOnly("@achievement_score"),
		flag("@is_hc"),
		flag("@has_rights"),
		flag("@is_group_admin"),
		flag("@is_owner"),
		writable("@position", ["x", "y"]),
		writableLabelled("@direction"),
		readOnly("@altitude"),
		optional(readOnly("@team", [writable("score"), labelled("color"), labelled("type")])),
		optional(variable("value", "text", "write", "remove")("@handitem")),
		optional(labelled("@effect")),
		flag("@is_frozen"),
		flag("@is_muted"),
		flag("@is_trading"),
		flag("@is_camera_controlled"),
		writableLabelled("@wired_effect"),
		optional(readOnly("@favourite_group_id")),
		optional(labelled("@dance")),
		optional(labelled("@sign")),
		flag("@is_idle"),
		readOnly("@room_entry", [labelled("method"), optional(readOnly("teleport_id"))]),
		optional(readOnly("@user_id")),
		optional(readOnly("@pet_id")),
		optional(readOnly("@bot_id")),
		optional(readOnly("@transaction", [
			flag("in_trade"),
			"start_time",
			"contract_id",
			labelled("state"),
			flag("can_accept"),
			"current_multiplier",
		])),
	],
	global: [
		created("wired_club"),
		readOnly("@furni_count"),
		readOnly("@user_count"),
		readOnly("@wired_timer"),
		readOnly(
			"@teams",
			["red", "green", "blue", "yellow"].map((team) => readOnly(team, [writable("score"), "size"])),
		),
		readOnly("@room_id"),
		readOnly("@group_id"),
		readOnly("@current_time", [
			"milliseconds_of_seconds",
			"seconds_of_minute",
			"minute_of_hour",
			"hour_of_day",
			labelled("day_of_week"),
			"day_of_month",
			"day_of_year",
			"week_of_year",
			labelled("month_of_year"),
			"year",
		]),
	],
	context: [
		created("wired_club"),
		readOnly("@selector_furni_count"),
		readOnly("@selector_user_count"),
		readOnly("@signal_furni_count"),
		readOnly("@signal_user_count"),
		optional(readOnly("@event", [
			readOnly("signal", ["antenna_id"]),
			labelled("chat", ["type", "style"]),
			readOnly("link", ["source_room_id"]),
			readOnly("variable_update", [
				"box_id",
				labelled("change_type"),
				"old_value",
				"new_value",
				"difference",
				labelled("change_origin"),
			]),
			readOnly("transaction_complete", [
				"multiplier",
				readOnly("deposit", ["furni_count", "coins_count"]),
				readOnly("withdrawal", ["furni_count", "coins_count"]),
			]),
			labelled("transaction_failed", ["reason"]),
		])),
	],
};
