extends GutTest
## The portfolio's games, for the More games page.

const BICHOKU_PLAY := "https://play.google.com/store/apps/details?id=com.churrinche.bichoku"
const BICHOKU_ITCH := "https://churrinche-games.itch.io/bichoku"
const MONEDITAS_PLAY := "https://play.google.com/store/apps/details?id=com.churrinche.moneditas"
const MONEDITAS_ITCH := "https://churrinche-games.itch.io/moneditas"


func test_every_game_has_its_fields() -> void:
	for g: Dictionary in KitGames.ALL:
		for key in ["slug", "name", "play_url", "itch_url", "released"]:
			assert_true(g.has(key), "%s has %s" % [g.get("slug", "?"), key])


func test_listed_hides_the_current_game() -> void:
	assert_eq(KitGames.listed("moneditas", &"play"), [{"name": "Bichoku", "url": BICHOKU_PLAY}])
	assert_eq(KitGames.listed("bichoku", &"play"), [{"name": "Moneditas", "url": MONEDITAS_PLAY}])


func test_listed_uses_itch_urls_in_itch_builds() -> void:
	assert_eq(KitGames.listed("moneditas", &"itch"), [{"name": "Bichoku", "url": BICHOKU_ITCH}])
	assert_eq(KitGames.listed("bichoku", &"itch"), [{"name": "Moneditas", "url": MONEDITAS_ITCH}])


func test_listed_hides_unreleased_games() -> void:
	var games: Array[Dictionary] = [
		{"slug": "a", "name": "A", "play_url": "pa", "itch_url": "ia", "released": true},
		{"slug": "b", "name": "B", "play_url": "pb", "itch_url": "ib", "released": false},
	]
	assert_eq(KitGames.listed("c", &"play", games), [{"name": "A", "url": "pa"}])
