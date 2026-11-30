extends GutTest
## The win's fanfare: a short show of fireworks in the game's inks.

const INKS: Array[Color] = [Color("#b07d1c"), Color("#9c4a2c"), Color("#3f6b8f")]


func _show(inks: Array[Color] = INKS) -> KitFireworks:
	var fw := KitFireworks.new(inks, 7)
	fw.size = Vector2(720, 1280)
	add_child_autofree(fw)
	return fw


func test_bursts_follow_the_schedule() -> void:
	var fw := _show()
	watch_signals(fw)
	fw.advance(0.0)
	assert_signal_emit_count(fw, "burst", 1)
	fw.advance(KitFireworks.BURST_EVERY * (KitFireworks.BURSTS - 1))
	assert_signal_emit_count(fw, "burst", KitFireworks.BURSTS)


func test_the_show_is_short_and_frees_itself() -> void:
	var fw := _show()
	assert_lt(KitFireworks.length(), 3.0)
	fw.advance(KitFireworks.length() + 0.05)
	assert_true(fw.is_queued_for_deletion())


func test_never_blocks_a_tap() -> void:
	assert_eq(_show().mouse_filter, Control.MOUSE_FILTER_IGNORE)


func test_each_burst_is_in_one_of_the_given_inks() -> void:
	var fw := _show()
	for i in KitFireworks.BURSTS:
		assert_has(INKS, fw.burst_color(i), "burst %d" % i)


func test_few_inks_still_fill_every_burst() -> void:
	var one: Array[Color] = [Color.RED]
	var fw := _show(one)
	for i in KitFireworks.BURSTS:
		assert_eq(fw.burst_color(i), Color.RED)


func test_same_seed_same_show() -> void:
	var a := KitFireworks.new(INKS, 3)
	var b := KitFireworks.new(INKS, 3)
	for i in KitFireworks.BURSTS:
		assert_eq(a.burst_color(i), b.burst_color(i))
	a.free()
	b.free()


func test_sparks_fall_and_fade() -> void:
	var v := Vector2(100, -100)
	var early := KitFireworks.spark_offset(v, 0.2)
	var late := KitFireworks.spark_offset(v, 0.9)
	assert_gt(early.y - v.y * 0.2, 0.0)
	assert_gt(late.y - v.y * 0.9, early.y - v.y * 0.2)
	assert_eq(KitFireworks.spark_alpha(0.0), 1.0)
	assert_eq(KitFireworks.spark_alpha(KitFireworks.SPARK_LIFE), 0.0)
