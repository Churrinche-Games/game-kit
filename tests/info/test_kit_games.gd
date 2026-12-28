extends GutTest
## The page of the studio's games. Released games open it for good, so its address can't change.

const PAGE := "https://churrinche-games.github.io/mas-juegos/"


func test_the_page_knows_the_game_its_store_and_its_language() -> void:
	assert_eq(KitGames.page_url("chin", &"play", "es"), PAGE + "?game=chin&store=play&lang=es")
	assert_eq(KitGames.page_url("telar", &"itch", "en"), PAGE + "?game=telar&store=itch&lang=en")


func test_a_locale_with_a_country_gives_its_language() -> void:
	assert_eq(KitGames.page_url("chin", &"play", "es_AR"), PAGE + "?game=chin&store=play&lang=es")
