The code is in [`greedy/play.ts`](greedy/play.ts).

- `leadTrick()`

// todo

- `followSuit()`

```mermaid
---
config:
  layout: dagre
---
flowchart LR
    A["Start followSuit"] --> C{"should teammate reveal themselves?"}
    C -- Yes --> D["Return the teammate card"]
    C -- No --> E{"willPartnerWin?"}
    E -- Yes --> F["bestToGiveAway"]
    E -- No --> H{"Beaten by a trump?"}
    H -- Yes --> I["cheapest"]
    H -- No --> J["TryAndWin"]

```

Important Util functions:

- TryAndWin: the second half of `followSuit()`

```mermaid
---
config:
  layout: dagre
---
flowchart LR
  A[Start trying to win] --> C[default = cheapest]
  C --> D{Any winning cards?}
  D -- No --> E[Return default]
  D -- Yes --> F{is last player?}
  F -- Yes --> G[Return lowest winning card]
  F -- No --> H[highestCard = top of winningCards]
  H --> I{highestCard can beat all remaining cards?}
  I -- Yes --> J[Return highestCard]
  I -- No --> E
```
