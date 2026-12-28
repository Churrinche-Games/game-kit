class_name KitGames
extends RefCounted
## "More games" opens a page of the studio's site, so released games show the new ones without an update.
## The page (mas-juegos in the site's repo) hides the game it's opened from, links to its store and
## has no donations. Its address and its options can't change: released games use them.

const PAGE := "https://churrinche-games.github.io/mas-juegos/"


static func page_url(slug: String, build_store: StringName, locale: String) -> String:
	return "%s?game=%s&store=%s&lang=%s" % [PAGE, slug, build_store, locale.left(2)]
