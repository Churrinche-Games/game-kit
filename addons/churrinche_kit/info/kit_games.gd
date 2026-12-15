class_name KitGames
extends RefCounted
## The portfolio's games, for the More games page. A game is listed once it is released; add it here
## with the release, then tag the kit.

const ALL: Array[Dictionary] = [
	{
		"slug": "bichoku",
		"name": "Bichoku",
		"play_url": "https://play.google.com/store/apps/details?id=com.churrinche.bichoku",
		"itch_url": "https://churrinche-games.itch.io/bichoku",
		"released": true,
	},
	{
		"slug": "moneditas",
		"name": "Moneditas",
		"play_url": "https://play.google.com/store/apps/details?id=com.churrinche.moneditas",
		"itch_url": "https://churrinche-games.itch.io/moneditas",
		"released": true,
	},
	{
		"slug": "comealfajores",
		"name": "Comealfajores",
		"play_url": "https://play.google.com/store/apps/details?id=com.churrinche.comealfajores",
		"itch_url": "https://churrinche-games.itch.io/comealfajores",
		"released": true,
	},
]


## Released games other than the current one, as {"name", "url"}: itch.io links in itch builds,
## Google Play links in every other build. `games` is for tests.
static func listed(
	current_slug: String, build_store: StringName, games: Array[Dictionary] = ALL
) -> Array[Dictionary]:
	var out: Array[Dictionary] = []
	for g: Dictionary in games:
		if g.released and g.slug != current_slug:
			var url: String = g.itch_url if build_store == &"itch" else g.play_url
			out.append({"name": g.name, "url": url})
	return out
