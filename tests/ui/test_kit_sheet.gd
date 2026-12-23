extends GutTest


## The game behind a sheet: keeps every input event that reaches it.
class Game:
	extends Control
	var got: Array[InputEvent] = []

	func _gui_input(event: InputEvent) -> void:
		got.append(event)

	func _unhandled_input(event: InputEvent) -> void:
		got.append(event)


var _opened: Array[String] = []
var _old_opener: Callable
var _old_emulate: bool
## The texts of the rows pressed on the sheet from _rows().
var _pressed: Array[String] = []


func before_each() -> void:
	_opened.clear()
	_old_opener = KitLinks.opener
	KitLinks.opener = func(url: String) -> void: _opened.append(url)
	_pressed.clear()
	_old_emulate = Input.emulate_touch_from_mouse


func after_each() -> void:
	KitLinks.opener = _old_opener
	Input.emulate_touch_from_mouse = _old_emulate


func _sheet() -> KitSheet:
	var host := Control.new()
	host.size = Vector2(720, 1280)
	add_child_autofree(host)
	var sheet := KitSheet.new()
	host.add_child(sheet)
	return sheet


func test_sheet_button_closes_and_calls() -> void:
	var sheet := _sheet()
	var calls := [0]
	var b := sheet.add_button("Go", func() -> void: calls[0] += 1)
	b.pressed.emit()
	assert_eq(calls[0], 1)
	assert_false(sheet.is_inside_tree())


func test_action_and_link_stay_open() -> void:
	var sheet := _sheet()
	var calls := [0]
	sheet.add_action("Do", func() -> void: calls[0] += 1).pressed.emit()
	sheet.add_link("Site", "https://example.org").pressed.emit()
	assert_eq(calls[0], 1)
	assert_eq(_opened, ["https://example.org"] as Array[String])
	assert_true(sheet.is_inside_tree())


func test_choice_presses_one() -> void:
	var sheet := _sheet()
	var picked := []
	var opts: Array[Dictionary] = [{"text": "A", "value": "a"}, {"text": "B", "value": "b"}]
	var row := sheet.add_choice(opts, "a", func(v: Variant) -> void: picked.append(v))
	var a: Button = row.get_child(0)
	var b: Button = row.get_child(1)
	assert_true(a.button_pressed)
	b.button_pressed = true  # what a tap does
	assert_eq(picked, ["b"])
	assert_false(a.button_pressed)
	assert_true(b.button_pressed)


func test_buttons_are_tall_and_never_take_focus() -> void:
	var sheet := _sheet()
	var b := sheet.add_button("Go")
	assert_gte(b.custom_minimum_size.y, 96.0)
	assert_eq(b.focus_mode, Control.FOCUS_NONE)


func test_long_text_scrolls() -> void:
	var sheet := _sheet()
	for i in 100:
		sheet.add_text("Line %d" % i)
	await wait_process_frames(3)
	assert_lte(sheet.panel().size.y, 1280 * 0.9 + 1)
	assert_gte(sheet.panel().position.y, 0.0)


func test_closed_emitted_once() -> void:
	var sheet := _sheet()
	watch_signals(sheet)
	sheet.close()
	sheet.close()
	assert_signal_emit_count(sheet, "closed", 1)


func test_short_wrapping_sheet_settles() -> void:
	# A real case: themed (font 30), wrapping text a bit wider than the panel's text column.
	for sentences in [2, 3, 4, 5, 6]:
		var sheet := _sheet()
		sheet.get_parent().theme = KitTheme.make(KitTheme.DEFAULTS)
		var resizes := [0]
		sheet.panel().resized.connect(func() -> void: resizes[0] += 1)
		sheet.add_title("Title")
		var text := ""
		for i in sentences:
			text += "Some fairly long sentence number %d that wraps around the panel width. " % i
		sheet.add_text(text)
		sheet.add_button("Close")
		await wait_process_frames(4)
		assert_lt(resizes[0], 10, "settles with %d sentences" % sentences)
		assert_eq(sheet.panel().size.x, KitSheet.WIDTH)
		var settled := sheet.panel().get_rect()
		await wait_process_frames(2)
		assert_eq(sheet.panel().get_rect(), settled)


func test_sheet_stays_inside_its_area() -> void:
	var sheet := _sheet()
	var area := Rect2(0, 100, 720, 1100)
	sheet.area_rect = area
	for i in 100:
		sheet.add_text("Line %d" % i)
	await wait_process_frames(3)
	assert_true(area.encloses(sheet.panel().get_rect()), str(sheet.panel().get_rect()))


func test_image_is_centred_at_its_height() -> void:
	var sheet := _sheet()
	var tex := PlaceholderTexture2D.new()
	tex.size = Vector2(200, 100)
	var image := sheet.add_image(tex, 150.0)
	assert_eq(image.texture, tex)
	assert_eq(image.custom_minimum_size.y, 150.0)
	assert_eq(image.stretch_mode, TextureRect.STRETCH_KEEP_ASPECT_CENTERED)


func test_long_rows_wrap_inside_the_panel() -> void:
	var sheet := _sheet()
	var long := "A switch whose label is much longer than the panel is wide, in any language"
	sheet.add_check(long, true, func(_on: bool) -> void: pass)
	sheet.add_button(long)
	await wait_process_frames(3)
	var panel := sheet.panel().get_rect()
	assert_eq(panel.size.x, KitSheet.WIDTH)
	assert_eq(panel.position.x, (720 - KitSheet.WIDTH) / 2)


## A sheet over a Game on a phone-sized touch screen (the headless window is only 64 px wide).
func _phone_sheet() -> KitSheet:
	Input.emulate_touch_from_mouse = true  # makes Godot report a touch screen
	var screen := SubViewport.new()
	screen.size = Vector2i(720, 1280)
	add_child_autofree(screen)
	var game := Game.new()
	game.size = screen.size
	screen.add_child(game)
	var sheet := KitSheet.new()
	game.add_child(sheet)
	return sheet


## One row of each kind, then that many lines of text.
func _rows(sheet: KitSheet, lines: int) -> Array[Button]:
	var options: Array[Dictionary] = [{"text": "A", "value": "a"}, {"text": "B", "value": "b"}]
	var rows: Array[Button] = [
		sheet.add_button("Button"),
		sheet.add_link("Link", "https://example.org"),
		sheet.add_check("Switch", false, func(_on: bool) -> void: pass),
		sheet.add_choice(options, "a", func(_value: Variant) -> void: pass).get_child(1),
	]
	for row in rows:
		row.pressed.connect(func() -> void: _pressed.append(row.text))
	for i in lines:
		sheet.add_text("Line %d" % i)
	return rows


## A finger down on the row, moved up by that much and lifted. A phone sends each touch event and
## the mouse event Godot makes from it.
func _swipe_up(row: Button, distance: float) -> void:
	const STEPS := 10
	var screen := row.get_viewport()
	var at := row.get_global_rect().get_center()
	_touch(screen, at, true)
	for i in STEPS:
		var step := Vector2(0, -distance / STEPS)
		at += step
		var drag := InputEventScreenDrag.new()
		drag.position = at
		drag.relative = step
		screen.push_input(drag, true)
		var motion := InputEventMouseMotion.new()
		motion.button_mask = MOUSE_BUTTON_MASK_LEFT
		motion.position = at
		motion.global_position = at
		motion.relative = step
		screen.push_input(motion, true)
	_touch(screen, at, false)


func _touch(screen: Viewport, at: Vector2, down: bool) -> void:
	var touch := InputEventScreenTouch.new()
	touch.position = at
	touch.pressed = down
	screen.push_input(touch, true)
	var click := InputEventMouseButton.new()
	click.button_index = MOUSE_BUTTON_LEFT
	click.button_mask = MOUSE_BUTTON_MASK_LEFT if down else 0
	click.position = at
	click.global_position = at
	click.pressed = down
	screen.push_input(click, true)


func test_drag_from_any_row_scrolls_without_pressing_it() -> void:
	for i in 4:
		var row := _rows(_phone_sheet(), 100)[i]
		await wait_process_frames(3)
		var before := row.global_position.y
		_swipe_up(row, 200)
		await wait_process_frames(1)
		assert_lt(row.global_position.y, before - 100, "%s: the sheet scrolled" % row.text)
		assert_eq(_pressed, [] as Array[String])


func test_tap_with_a_finger_wobble_presses_on_a_long_sheet() -> void:
	for i in 4:
		var row := _rows(_phone_sheet(), 100)[i]
		var text := row.text
		await wait_process_frames(3)
		_pressed.clear()
		_swipe_up(row, 8)
		assert_eq(_pressed, [text] as Array[String])


func test_sliding_tap_presses_when_there_is_nothing_to_scroll() -> void:
	for i in 4:
		var row := _rows(_phone_sheet(), 1)[i]
		var text := row.text
		await wait_process_frames(3)
		_pressed.clear()
		_swipe_up(row, 30)
		assert_eq(_pressed, [text] as Array[String])


func test_touches_never_reach_the_game_behind() -> void:
	for lines in [1, 100]:
		var sheet := _phone_sheet()
		var game: Game = sheet.get_parent()
		var rows := _rows(sheet, lines)
		await wait_process_frames(3)
		for row in rows.slice(1):  # the first one closes the sheet
			_swipe_up(row, 0)
			_swipe_up(row, 200)
			await wait_process_frames(1)
		assert_eq(game.got.size(), 0, "with %d lines" % lines)
		sheet.close()
		_touch(game.get_viewport(), Vector2(360, 640), true)
		assert_gt(game.got.size(), 0, "the game gets touches once the sheet is closed")
		await wait_process_frames(1)
