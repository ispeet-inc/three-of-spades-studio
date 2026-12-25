# Decisions

One short file for each choice that is hard to undo.

| Record                                                                            | Status   |
| --------------------------------------------------------------------------------- | -------- |
| [0001: Phone play is designed for landscape first](0001-phone-landscape-first.md) | accepted |
| [0002: Later games cut the deck](0002-cut-the-deck.md)                            | accepted |
| [0003: Game rules live only in the engine](0003-rules-only-in-the-engine.md)      | accepted |
| [0004: Sagas are removed in M1 and Redux in M3](0004-sagas-go-before-redux.md)    | accepted |
| [0005: Players see only their own view](0005-players-see-only-their-view.md)      | accepted |

## How to add one

1. Copy [template.md](template.md) to the next number, for example
   `0003-short-name.md`. Keep it to about 15 lines of plain English.
2. `tech-lead` writes it as `proposed`. Only the owner makes it `accepted`.
3. Add it to the table above.

"Enforces" says in one line what the decision stops someone doing. If that is hard to
write, it is not a decision yet.

Do not argue an accepted decision again. If it is wrong, add a new record that
replaces it, and mark the old one `replaced by NNNN`. A PR that changes a decision
must add a new record.
