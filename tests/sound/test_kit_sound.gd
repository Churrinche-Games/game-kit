extends GutTest


## A silent 16-bit mono WAV of the given length. (data is copied in: Godot returns packed arrays
## by value, so resizing wav.data in place would change a copy.)
func _wav(seconds := 0.1) -> AudioStreamWAV:
	var wav := AudioStreamWAV.new()
	wav.format = AudioStreamWAV.FORMAT_16_BITS
	wav.mix_rate = 22050
	var data := PackedByteArray()
	data.resize(int(22050 * seconds) * 2)
	wav.data = data
	return wav


func _sound() -> KitSound:
	var sound := KitSound.new()
	add_child_autofree(sound)
	sound.add_effect(&"tap", _wav())
	return sound


func test_plays_known_effect() -> void:
	var sound := _sound()
	watch_signals(sound)
	sound.play(&"tap")
	assert_signal_emitted_with_parameters(sound, "played", [&"tap"])


func test_unknown_effect_is_silent() -> void:
	var sound := _sound()
	watch_signals(sound)
	sound.play(&"nope")
	assert_signal_not_emitted(sound, "played")


func test_effects_off_is_silent() -> void:
	var sound := _sound()
	sound.effects_on = false
	watch_signals(sound)
	sound.play(&"tap")
	assert_signal_not_emitted(sound, "played")


func test_music_off_by_default() -> void:
	var sound := _sound()
	sound.set_music(_wav())
	assert_false(sound.music_on)
	assert_false(sound.is_music_playing())


func test_music_toggle_starts_and_stops() -> void:
	var sound := _sound()
	sound.set_music(_wav())
	sound.music_on = true
	assert_true(sound.is_music_playing())
	sound.music_on = false
	assert_false(sound.is_music_playing())


func test_music_on_without_a_stream_is_quiet() -> void:
	var sound := _sound()
	sound.music_on = true
	assert_false(sound.is_music_playing())
	sound.set_music(_wav())
	assert_true(sound.is_music_playing())


func test_five_quick_effects_use_four_players() -> void:
	var sound := _sound()
	watch_signals(sound)
	for i in 5:
		sound.play(&"tap")
	assert_signal_emit_count(sound, "played", 5)
	assert_eq(sound.find_children("*", "AudioStreamPlayer", false, false).size(), 5)


func test_music_set_before_entering_the_tree_starts_when_ready() -> void:
	var sound := KitSound.new()
	sound.music_on = true
	sound.set_music(_wav())
	add_child_autofree(sound)
	assert_true(sound.is_music_playing())
	sound.set_music(null)
	assert_false(sound.is_music_playing())


func test_a_long_effect_is_not_cut_by_quick_ones() -> void:
	var sound := _sound()
	var long := _wav(1.3)
	assert_almost_eq(long.get_length(), 1.3, 0.01)
	sound.add_effect(&"fanfare", long)
	var now := [0.0]
	sound.clock = func() -> float: return now[0]
	sound.play(&"fanfare")
	for i in 4:
		now[0] = 0.1 + i * 0.28
		sound.play(&"tap")
	var players := sound.find_children("*", "AudioStreamPlayer", false, false)
	var holders := players.filter(func(p: AudioStreamPlayer) -> bool: return p.stream == long)
	assert_eq(holders.size(), 1, "the fanfare keeps its player")


func test_when_all_are_busy_the_one_ending_first_is_reused() -> void:
	var sound := _sound()
	var long := _wav(2.0)
	sound.add_effect(&"long", long)
	var now := [0.0]
	sound.clock = func() -> float: return now[0]
	for i in 3:
		sound.play(&"long")
	sound.play(&"tap")  # ends at 0.1 s, before the long ones
	now[0] = 0.05
	sound.play(&"tap")
	var players := sound.find_children("*", "AudioStreamPlayer", false, false)
	assert_eq(players.filter(func(p: AudioStreamPlayer) -> bool: return p.stream == long).size(), 3)


## A WAV imported without looping has loop_end 0: looping it as is would loop an empty range,
## which is silence (Moneditas 0.1.0 shipped with no music this way).
func test_music_loops_the_whole_stream_when_imported_without_a_loop() -> void:
	var wav := _wav(2.0)
	assert_eq(wav.loop_end, 0)
	_sound().set_music(wav)
	assert_eq(wav.loop_mode, AudioStreamWAV.LOOP_FORWARD)
	assert_eq(wav.loop_begin, 0)
	assert_eq(wav.loop_end, 44100)


func test_music_keeps_a_loop_the_import_set() -> void:
	var wav := _wav(2.0)
	wav.loop_mode = AudioStreamWAV.LOOP_FORWARD
	wav.loop_begin = 100
	wav.loop_end = 30000
	_sound().set_music(wav)
	assert_eq([wav.loop_begin, wav.loop_end], [100, 30000])


func test_music_speed_changes_the_music_only() -> void:
	var sound := _sound()
	sound.set_music(_wav())
	sound.music_on = true
	var players := sound.find_children("*", "AudioStreamPlayer", false, false)
	var before := players.map(func(p: AudioStreamPlayer) -> float: return p.pitch_scale)
	assert_eq(before, [1.0, 1.0, 1.0, 1.0, 1.0])
	sound.music_speed = 1.2
	var faster := 0
	for p: AudioStreamPlayer in players:
		if is_equal_approx(p.pitch_scale, 1.2):
			faster += 1
	assert_eq(faster, 1)
	assert_true(sound.is_music_playing(), "no restart")


func test_music_speed_stays_above_zero() -> void:
	var sound := _sound()
	sound.music_speed = 0.0
	assert_gt(sound.music_speed, 0.0)


func _playing(sound: KitSound, effect: StringName) -> AudioStream:
	var now: float = sound.clock.call() + 1.0
	sound.clock = func() -> float: return now
	sound.play(effect)
	return sound._last.get(effect)


func test_takes_are_all_heard_and_never_twice_in_a_row() -> void:
	var sound := _sound()
	var takes: Array[AudioStream] = [_wav(), _wav(), _wav()]
	sound.add_takes(&"step", takes)
	var heard := {}
	var last: AudioStream = null
	for i in 60:
		var stream := _playing(sound, &"step")
		assert_ne(stream, last)
		assert_has(takes, stream)
		heard[stream] = true
		last = stream
	assert_eq(heard.size(), 3)


func test_takes_are_announced_by_the_effect_name() -> void:
	var sound := _sound()
	sound.add_takes(&"step", [_wav(), _wav()] as Array[AudioStream])
	watch_signals(sound)
	sound.play(&"step")
	assert_signal_emitted_with_parameters(sound, "played", [&"step"])


func test_one_take_repeats_and_none_is_silent() -> void:
	var sound := _sound()
	var only := _wav()
	sound.add_takes(&"one", [only] as Array[AudioStream])
	sound.add_takes(&"none", [] as Array[AudioStream])
	assert_eq([_playing(sound, &"one"), _playing(sound, &"one")], [only, only])
	watch_signals(sound)
	sound.play(&"none")
	assert_signal_not_emitted(sound, "played")
