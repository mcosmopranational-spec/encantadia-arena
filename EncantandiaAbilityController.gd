# ENCANTANDIA — REALISTIC ABILITY CONTROLLER
# Godot 4.x | Attach this script to a Node3D child of each existing character.
# Keeps your Blender character meshes/rigs untouched.
#
# Setup:
# 1. Add a Node3D named AbilityController under each character.
# 2. Attach this script to it.
# 3. Set emitter_path to the character's WandTip, StaffTip, GemSocket, or hand socket.
# 4. Call cast_slot(0..4, target) from your skill buttons.
# 5. Connect ability_hit(target, damage, ability_name) to your health/damage system.

class_name EncantandiaAbilityController
extends Node3D

signal ability_started(character_name: String, ability_name: String)
signal ability_hit(target: Node3D, damage: float, ability_name: String)
signal ability_finished(ability_name: String)

@export var character_name: String = "Mitena"
@export var emitter_path: NodePath
@export var projectile_speed: float = 22.0
@export var default_range: float = 24.0
@export var charge_time_multiplier: float = 1.0
@export var damage_multiplier: float = 1.0

var _cooldowns: Array[float] = [0.0, 0.0, 0.0, 0.0, 0.0]
var _busy := false
var _emitter: Node3D
var _active_tweens: Array[Tween] = []

# Each character has five distinct abilities:
# 0-3 are combat skills; 4 is that character's signature/ultimate.
const ROSTER := {
	"Kala": {"element":"shadow", "color":Color(0.20,0.12,0.38), "skills":[
		["Umbral Bolt",18,1.0,1.8],["Night Veil",12,0.7,4.0],["Shadow Bind",24,1.2,5.0],["Eclipse Burst",32,1.5,8.0],["Queen of the Hollow",58,2.5,18.0]]},
	"Mitena": {"element":"ice", "color":Color(0.45,0.88,1.0), "skills":[
		["Frost Beam",22,1.1,2.0],["Crystal Prison",28,1.4,6.0],["Glacial Blast",30,1.5,7.0],["Frozen Shards",25,0.9,5.0],["Eternal Winter",62,2.8,20.0]]},
	"Alena": {"element":"water", "color":Color(0.12,0.55,1.0), "skills":[
		["Aqua Lance",20,0.9,2.0],["Tidal Guard",10,0.8,5.0],["Water Serpent",28,1.3,6.0],["Rising Current",26,1.2,7.0],["Ocean's Wrath",60,2.6,18.0]]},
	"Danaya": {"element":"earth", "color":Color(0.30,0.78,0.32), "skills":[
		["Vine Snare",18,1.0,3.0],["Terra Spikes",24,1.1,5.0],["Emerald Shield",12,0.8,6.0],["Earthquake",32,1.6,8.0],["Heart of Nature",58,2.6,18.0]]},
	"Pirena": {"element":"fire", "color":Color(1.0,0.22,0.055), "skills":[
		["Flame Arc",20,0.8,2.0],["Blazing Spear",26,1.1,4.0],["Inferno Ring",28,1.4,7.0],["Dragonfire",36,1.7,9.0],["Crimson Sun",65,2.8,20.0]]},
	"Amihan": {"element":"air", "color":Color(0.68,0.88,1.0), "skills":[
		["Wind Cutter",18,0.7,1.5],["Cyclone Step",12,0.6,4.0],["Sky Lance",25,1.0,4.0],["Tempest Wall",28,1.4,8.0],["Sovereign Tempest",60,2.5,18.0]]},
	"Ether": {"element":"arcane", "color":Color(0.72,0.42,1.0), "skills":[
		["Astral Shot",22,0.9,2.0],["Rift Pulse",25,1.1,5.0],["Arcane Chains",24,1.2,5.0],["Starfall",34,1.6,9.0],["Cosmic Collapse",64,2.8,20.0]]},
	"Avria": {"element":"light", "color":Color(1.0,0.86,0.42), "skills":[
		["Radiant Bolt",20,0.8,2.0],["Prism Guard",12,0.8,5.0],["Solar Flare",27,1.2,6.0],["Heaven's Spear",34,1.5,8.0],["Dawn Ascendant",62,2.7,18.0]]},
	"Adhara": {"element":"star", "color":Color(1.0,0.48,0.78), "skills":[
		["Stardust Shot",19,0.8,2.0],["Constellation Bind",23,1.1,5.0],["Nebula Wave",28,1.3,6.0],["Meteor Bloom",35,1.6,9.0],["Celestial Dominion",63,2.8,20.0]]},
	"Emre": {"element":"lightning", "color":Color(0.95,0.88,0.20), "skills":[
		["Volt Strike",21,0.7,1.8],["Thunder Dash",16,0.6,4.0],["Chain Lightning",27,1.0,5.0],["Storm Breaker",34,1.4,8.0],["Thunder Sovereign",64,2.5,18.0]]},
	"Arde": {"element":"magma", "color":Color(1.0,0.30,0.08), "skills":[
		["Magma Shot",22,1.0,2.0],["Lava Fissure",27,1.3,5.0],["Molten Armor",14,0.9,6.0],["Volcanic Burst",36,1.6,9.0],["Worldfire Eruption",66,2.8,20.0]]},
	"Cassiopeia": {"element":"cosmic", "color":Color(0.55,0.40,1.0), "skills":[
		["Royal Starbolt",22,0.9,2.0],["Astral Mirror",14,0.9,5.0],["Galaxy Spiral",28,1.3,6.0],["Comet Rain",36,1.7,9.0],["Empress of the Cosmos",68,3.0,22.0]]},
	"Haliya": {"element":"moon", "color":Color(0.70,0.78,1.0), "skills":[
		["Moonbeam",20,0.9,2.0],["Lunar Veil",12,0.8,5.0],["Crescent Blades",26,1.1,5.0],["Moonfall",33,1.5,8.0],["Lunar Eclipse",62,2.7,19.0]]},
	"Agua": {"element":"water", "color":Color(0.10,0.72,0.95), "skills":[
		["Water Needle",18,0.7,1.8],["Tsunami Push",25,1.1,5.0],["Aqua Barrier",12,0.8,5.0],["Maelstrom",32,1.5,8.0],["Abyssal Tide",60,2.6,18.0]]},
	"Alipato": {"element":"fire", "color":Color(1.0,0.48,0.12), "skills":[
		["Cinder Shot",18,0.7,1.8],["Fire Dash",16,0.6,4.0],["Flare Volley",26,1.0,5.0],["Wildfire Wave",33,1.4,8.0],["Blazing Phoenix",62,2.6,19.0]]},
	"Sari-a": {"element":"nature", "color":Color(0.38,0.85,0.48), "skills":[
		["Petal Dart",18,0.7,1.8],["Thorn Cage",23,1.0,5.0],["Blooming Ward",12,0.8,5.0],["Forest Wrath",30,1.4,8.0],["Primordial Bloom",59,2.6,18.0]]},
	"Avilan": {"element":"wind", "color":Color(0.52,0.92,0.82), "skills":[
		["Gale Shot",19,0.7,1.8],["Air Step",12,0.6,4.0],["Pressure Wave",26,1.0,5.0],["Skybreaker",33,1.4,8.0],["Eye of the Storm",61,2.6,18.0]]},
	"Minea": {"element":"crystal", "color":Color(0.55,0.95,0.95), "skills":[
		["Crystal Dart",20,0.8,2.0],["Gemstone Guard",13,0.8,5.0],["Prismatic Cage",25,1.2,6.0],["Shatterstorm",34,1.5,8.0],["Heart of the Crystal",63,2.8,19.0]]},
	"Gargan": {"element":"dark_earth", "color":Color(0.35,0.25,0.22), "skills":[
		["Ruin Fist",22,0.7,2.0],["Obsidian Armor",14,0.8,5.0],["Quake Breaker",28,1.2,6.0],["Abyssal Tremor",36,1.6,9.0],["Colossus Wrath",68,2.8,20.0]]}
}

func _ready() -> void:
	_emitter = get_node_or_null(emitter_path) as Node3D
	if not ROSTER.has(character_name):
		push_warning("Unknown ENCANTANDIA character: " + character_name)

func get_skill_list() -> Array:
	if not ROSTER.has(character_name):
		return []
	return ROSTER[character_name]["skills"]

func get_skill_info(slot: int) -> Dictionary:
	if slot < 0 or slot > 4 or not ROSTER.has(character_name):
		return {}
	var s: Array = ROSTER[character_name]["skills"][slot]
	return {"name":s[0], "damage":s[1], "charge":s[2], "cooldown":s[3],
		"element":ROSTER[character_name]["element"], "color":ROSTER[character_name]["color"]}

func get_cooldown(slot: int) -> float:
	if slot < 0 or slot > 4:
		return 0.0
	return maxf(0.0, _cooldowns[slot])

# Call this from your mobile skill button:
# await $AbilityController.cast_slot(0, enemy)
func cast_slot(slot: int, target: Node3D) -> bool:
	if _busy or slot < 0 or slot > 4 or not is_instance_valid(target):
		return false
	if not ROSTER.has(character_name) or _cooldowns[slot] > 0.0:
		return false

	var info := get_skill_info(slot)
	_busy = true
	_cooldowns[slot] = float(info["cooldown"])
	ability_started.emit(character_name, str(info["name"]))

	var origin := _get_emitter_position()
	var color: Color = info["color"]
	_create_charge_effect(origin, color, float(info["charge"]) * charge_time_multiplier)
	await get_tree().create_timer(float(info["charge"]) * charge_time_multiplier).timeout

	if not is_instance_valid(target):
		_busy = false
		ability_finished.emit(str(info["name"]))
		return false

	# Recalculate target position after charge, so moving opponents can be tracked.
	var destination := target.global_position + Vector3.UP * 1.0
	var projectile := _create_projectile(origin, color, str(info["element"]), slot == 4)
	var distance := origin.distance_to(destination)
	var duration := clampf(distance / maxf(projectile_speed, 1.0), 0.12, 1.4)
	var tween := create_tween()
	_active_tweens.append(tween)
	tween.tween_property(projectile, "global_position", destination, duration).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
	await tween.finished

	if is_instance_valid(projectile):
		projectile.queue_free()
	if is_instance_valid(target):
		_create_impact_effect(destination, color, slot == 4)
		ability_hit.emit(target, float(info["damage"]) * damage_multiplier, str(info["name"]))

	_busy = false
	ability_finished.emit(str(info["name"]))
	return true

func _get_emitter_position() -> Vector3:
	if is_instance_valid(_emitter):
		return _emitter.global_position
	return global_position + Vector3.UP * 1.4 + (-global_transform.basis.z * 0.8)

func _create_charge_effect(pos: Vector3, color: Color, duration: float) -> void:
	var orb := MeshInstance3D.new()
	var mesh := SphereMesh.new()
	mesh.radius = 0.12
	mesh.height = 0.24
	orb.mesh = mesh
	orb.material_override = _glow_material(color)
	get_tree().current_scene.add_child(orb)
	orb.global_position = pos
	var tw := create_tween()
	tw.set_parallel(true)
	tw.tween_property(orb, "scale", Vector3.ONE * 2.4, maxf(duration, 0.1))
	tw.tween_property(orb, "position", pos + Vector3.UP * 0.12, maxf(duration, 0.1))
	tw.chain().tween_callback(orb.queue_free)

func _create_projectile(pos: Vector3, color: Color, element: String, ultimate: bool) -> MeshInstance3D:
	var orb := MeshInstance3D.new()
	var mesh := SphereMesh.new()
	mesh.radius = 0.22 if not ultimate else 0.38
	mesh.height = mesh.radius * 2.0
	mesh.radial_segments = 24
	mesh.rings = 12
	orb.mesh = mesh
	orb.material_override = _glow_material(color)
	get_tree().current_scene.add_child(orb)
	orb.global_position = pos
	orb.scale = Vector3.ONE * (1.35 if ultimate else 1.0)
	var core := MeshInstance3D.new()
	var core_mesh := SphereMesh.new()
	core_mesh.radius = 0.09
	core_mesh.height = 0.18
	core.mesh = core_mesh
	core.material_override = _glow_material(Color.WHITE)
	orb.add_child(core)
	if element in ["lightning", "wind", "air"]:
		orb.rotation.z = 0.25
	return orb

func _create_impact_effect(pos: Vector3, color: Color, ultimate: bool) -> void:
	var impact := MeshInstance3D.new()
	var ring := TorusMesh.new()
	ring.inner_radius = 0.18
	ring.outer_radius = 0.28
	ring.rings = 12
	ring.ring_segments = 24
	impact.mesh = ring
	impact.material_override = _glow_material(color)
	get_tree().current_scene.add_child(impact)
	impact.global_position = pos
	impact.scale = Vector3.ONE * 0.25
	var tw := create_tween()
	tw.set_parallel(true)
	var end_scale := Vector3.ONE * (4.5 if ultimate else 2.4)
	tw.tween_property(impact, "scale", end_scale, 0.38).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	tw.tween_property(impact, "rotation", Vector3(PI * 0.5, 0.0, PI), 0.38)
	tw.chain().tween_callback(impact.queue_free)

	var pulse := MeshInstance3D.new()
	var sphere := SphereMesh.new()
	sphere.radius = 0.3
	sphere.height = 0.6
	pulse.mesh = sphere
	pulse.material_override = _glow_material(color)
	get_tree().current_scene.add_child(pulse)
	pulse.global_position = pos
	pulse.scale = Vector3.ONE * 0.2
	var pulse_tween := create_tween()
	pulse_tween.tween_property(pulse, "scale", Vector3.ONE * (3.5 if ultimate else 1.8), 0.32)
	pulse_tween.parallel().tween_property(pulse, "transparency", 1.0, 0.32)
	pulse_tween.tween_callback(pulse.queue_free)

func _glow_material(color: Color) -> StandardMaterial3D:
	var mat := StandardMaterial3D.new()
	mat.albedo_color = color
	mat.emission_enabled = true
	mat.emission = color
	mat.emission_energy_multiplier = 3.5
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.albedo_color.a = 0.92
	return mat

func _process(delta: float) -> void:
	for i in range(_cooldowns.size()):
		_cooldowns[i] = maxf(0.0, _cooldowns[i] - delta)

func play_transformation_effect() -> void:
	var info: Dictionary = ROSTER.get(character_name, {})
	if info.is_empty():
		return
	var color: Color = info["color"]
	var pos := global_position + Vector3.UP
	_create_charge_effect(pos, color, 0.9)
	_create_impact_effect(pos, color, true)
