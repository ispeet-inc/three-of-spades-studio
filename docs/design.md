# Design

What the app looks like and why. The exact values live in the code, so change them
there. Add new design choices to this page.

## Where it is defined

| What                                                 | Where                                                                                      |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Colours, spacing, shadows, gradients, animation time | CSS variables under `:root` in [`src/index.css`](../src/index.css)                         |
| Tailwind class names for them, fonts and animations  | [`tailwind.config.ts`](../tailwind.config.ts)                                              |
| Other palettes we have tried, not used in the game   | `/palettes` in the running app, from [`src/pages/Palettes.tsx`](../src/pages/Palettes.tsx) |

## Colours

The look is a casino table: green felt with gold highlights.

| Colour       | CSS variable     | Used for                            |
| ------------ | ---------------- | ----------------------------------- |
| Gold         | `--gold`         | Main accent: buttons and highlights |
| Felt green   | `--felt-green`   | Table and background                |
| Casino red   | `--casino-red`   | Red accent                          |
| Casino black | `--casino-black` | Text on gold                        |
| Casino white | `--casino-white` | Off-white                           |
| Card red     | `--card-red`     | Hearts and diamonds                 |
| Card black   | `--card-black`   | Spades and clubs                    |
| Card face    | `--card-bg`      | Card background                     |

Shared components use names based on their role instead: `--primary` (gold),
`--secondary` and `--muted` (greens), `--accent` (orange-red) and `--destructive`
(red).

Use these names instead of typing colour values into components.
