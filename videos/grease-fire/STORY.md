# grease-fire

```yaml
story_id: grease-fire
title_working: Why You Should Never Throw Water On A Grease Fire
target_duration_seconds: 30-36
format: 9:16
script_status: approved   # owner 2026-12-07: "Go for it" (v2)
look_status: not_started
assets_status: not_started
animatic_status: not_started
final_status: not_started
claude_branch: claude/keen-brown-kfp2nk
```

Why this topic: owner pick 2026-12-07 from the "why you should never..." list. Everyday (everyone has a stove and a
pan of oil), a common wrong instinct (water puts out fire), a huge on-screen failure (the fireball), and a
useful fix. Owner asks for: rich detail and particles (flames, smoke, oil droplets, steam) and zoom-in **blueprint
breakdowns** of the science.

## Premise / hook
Frame 0: a pan of oil on fire, a hand with a cup of water ("This fire won't go out with water"); the fireball by ~4 s.

## Arc
Claim (one cup of water does this) -> rewind: a guy frying, distracted, the oil catches fire -> he throws a cup of
water -> BLUEPRINT 1: water is denser than oil, it sinks to the bottom -> BLUEPRINT 2: the oil is over 600 F, the water
flashes to steam, ~1,700x bigger -> BLUEPRINT 3: the steam blasts up and shreds the burning oil into a mist of
droplets, each catches fire at once -> FIREBALL -> rewind: heat off, lid on, no oxygen, the flame dies -> leave it on.

## Facts
| Claim | Source URL | Confidence | Wording constraint |
|---|---|---|---|
| Never use water on a grease fire; it makes the burning oil splash/erupt | https://www.nfpa.org/education-and-research/home-fire-safety/cooking ; https://www.usfa.fema.gov/prevention/home-fires/prevent-fires/cooking/ | confirmed | "never throw water on it" |
| Water is denser than cooking oil (~1.0 vs ~0.92 g/cm3), so it sinks below the oil | standard physical data | confirmed | "heavier than oil, it sinks" |
| Water turns to steam and expands ~1,700 times in volume (at 100 C, 1 atm) | standard (steam tables; common fire-service figure) | confirmed | "about 1,700 times bigger" |
| Cooking oil catches fire around its flash/fire point, ~600 F (~315 C) and up | e.g. https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6146348/ (oil flash points) ; fire-service training | confirmed (range) | "over 600 degrees" |
| The steam throws burning oil up as fine droplets that ignite together (fireball) | NFPA / fire-department demos | confirmed | describe, no number of droplets beyond "millions" (illustrative) |
| Fix: turn off the heat, slide a lid (or baking sheet) on, leave it on until cool; never move the pan | NFPA, USFA links above | confirmed | "turn off the heat, slide on a lid, leave it on" |
| Cooking is the leading cause of US home fires | NFPA link above | confirmed | not in the script (optional) |

## Characters, place
- One guy (apron or hoodie) cooking; maybe a roommate who yells "NO!" at the throw.
- One kitchen at night: stove, a pan of oil, a range hood, cabinets, a fridge, a window, a smoke alarm on the ceiling.

## Look notes
- Effects (Claude): flames (layered, flickering, embers), smoke, oil spatter, steam, the fireball (particle burst),
  heat shimmer, smoke alarm flash.
- Blueprint breakdowns: the camera pushes in to the pan; the world fades to a blue grid with white line art, a cutaway
  of the pan with labelled layers (oil / water), temperature callouts, a 1 -> 1,700 counter as a droplet becomes a
  steam bubble, arrows for the upward blast, droplets lighting one by one. Then the camera pulls back out into the real
  kitchen right as the fireball goes off. One continuous camera.
