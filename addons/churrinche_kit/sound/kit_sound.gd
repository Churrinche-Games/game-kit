class_name KitSound
extends Node
## Sound effects (a few players, so quick effects overlap; a new effect takes a free player, or the
## one whose sound ends first, so a long fanfare isn't cut by quick effects) and one looping music
## track, each with its own on/off switch. The game saves the switches. An effect can have several
## takes (Payada Sound Engine makes them): each play picks one, never the same twice in a row.

signal played(name: StringName)

const EFFECT_PLAYERS := 4

var effects_on := true
## Seconds, for choosing a free player (tests replace it).
var clock: Callable = func() -> float: return Time.get_ticks_msec() / 1000.0
var music_on := false:
	set(value):
		music_on = value
		_update_music()
## How fast the music plays, 1 as recorded. Like a tape, faster is also higher; it never restarts.
var music_speed := 1.0:
	set(value):
		music_speed = maxf(0.1, value)
		_music.pitch_scale = music_speed

## Every effect's takes: StringName to Array[AudioStream].
var _effects := {}
## The take each effect played last.
var _last := {}
var _players: Array[AudioStreamPlayer] = []
## When each player's current sound ends, in clock seconds.
var _ends: Array[float] = []
var _music: AudioStreamPlayer
var _music_started := false


func _init() -> void:
	for i in EFFECT_PLAYERS:
		var player := AudioStreamPlayer.new()
		_players.append(player)
		_ends.append(0.0)
		add_child(player)
	_music = AudioStreamPlayer.new()
	add_child(_music)


func add_effect(effect: StringName, stream: AudioStream) -> void:
	add_takes(effect, [stream] as Array[AudioStream])


func add_takes(effect: StringName, takes: Array[AudioStream]) -> void:
	_effects[effect] = takes


func play(effect: StringName) -> void:
	if not effects_on or _effects.get(effect, []).is_empty():
		return
	var now: float = clock.call()
	var pick := 0
	for i in EFFECT_PLAYERS:
		if _ends[i] < _ends[pick]:
			pick = i
	var player := _players[pick]
	var stream := _another_take(effect)
	_ends[pick] = now + stream.get_length()
	player.stream = stream
	if player.is_inside_tree():
		player.play()
	played.emit(effect)


func _another_take(effect: StringName) -> AudioStream:
	var takes: Array[AudioStream] = _effects[effect]
	var others := takes.filter(func(take: AudioStream) -> bool: return take != _last.get(effect))
	_last[effect] = takes[0] if others.is_empty() else others.pick_random()
	return _last[effect]


## The music loops; it starts now if music is on. A WAV imported without a loop has loop_end 0,
## an empty loop that plays as silence, so it then loops whole.
func set_music(stream: AudioStream) -> void:
	if stream is AudioStreamWAV:
		var wav := stream as AudioStreamWAV
		wav.loop_mode = AudioStreamWAV.LOOP_FORWARD
		if wav.loop_end <= wav.loop_begin:
			wav.loop_begin = 0
			wav.loop_end = roundi(wav.get_length() * wav.mix_rate)
	elif stream != null and "loop" in stream:
		stream.set("loop", true)
	_music.stream = stream
	_music_started = false
	_update_music()


func is_music_playing() -> bool:
	return _music_started


func _update_music() -> void:
	var should := music_on and _music.stream != null
	if should and not _music_started:
		_music_started = true
		if _music.is_inside_tree():
			_music.play()
	elif not should and _music_started:
		_music_started = false
		_music.stop()


func _ready() -> void:
	if _music_started and not _music.playing:
		_music.play()
