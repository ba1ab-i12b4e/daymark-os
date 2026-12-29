# Finance (rand, ZAR)

Version 0.7.2. Everything is saved on your device only (and in your backup file).

## Tabs
- **Overview:** money in, money out and what is left this month; where it went (by category); the last six months; savings and how long they would last.
- **Entries:** everything logged this month, by day. Tap one to edit or delete. Filter by money out, money in or set aside.
- **Budget:** a monthly amount per category (leave empty for no budget) with a calm progress bar. Add or remove categories here.
- **Savings:** savings goals (with or without a target). "Set money aside" records an entry for that goal.

## Entry types
| Type | Meaning |
|---|---|
| Money out | An expense, with a category |
| Money in | Income |
| Set aside | Money moved into a savings goal. It leaves "left this month" but is not spent |

**Left this month = money in − money out − set aside.**

## How amounts work
Amounts are stored as whole cents (`12345` = R 123,45) so totals never drift. You can type `250`, `1 234,50`, `1234.50` or `R1,234.50`.

## Financial goals (1, 3, 5 and 10 years), joined
The goals share one running total and each carries on from the one before it (1 year R100 000, 3 years R500 000 means the 3 year step runs from R100 000 to R500 000). A goal left empty is skipped. Use Hide to collapse the card.

## Hide amounts
The Finance page has a Hide amounts button (setting `privacy.hideAmounts`). While on, `formatZar` in `core/money.js` returns "R ••••"; `formatZarReal` always gives the real figure (used for AI prompts). 

The Overview shows four long-term targets (defaults R100 000, R500 000, R1 000 000 and "to be decided" for 10 years). Progress is your total set aside across all savings goals. "Edit goals" changes them; an empty box means "to be decided". Stored in settings as `finance.goals.y1`, `y3`, `y5`, `y10` (cents, 0 = undecided).

## Breathing room
"Savings cover about X months" = total set aside ÷ your average monthly spending (the last up to 3 months that have spending, this month included). With no spending logged it asks you to log some first.

## XP
Logging money on **3 or more different days in a week** (Monday to Sunday) earns a small one-off XP reward (default 20, editable in Progress → Rules; set 0 to switch off). It rewards the habit of tracking, not the amount spent. If you later delete entries so fewer than 3 days remain, the XP is taken back.

## Data (database version 5)
- `transactions`: `{ id, type, amount, date, category, note, goalId, createdAt }`
- `budgets`: `{ category, amount }` (key is the category name)
- `savingsgoals`: `{ id, title, target, createdAt }` (`target` 0 = none)
- Categories live in settings (`finance.categories`).

Deleting a savings goal keeps its entries (they still count in your totals). Removing a category keeps past entries.

## Events sent
`finance:week-logged { weekStart, days }` and `finance:week-unlogged { weekStart }`, heard by Progress.

## Changing things
- Starter categories: `DEFAULT_SETTINGS.finance.categories` in `js/core/config.js` (only affects new installs; existing users edit theirs on the Budget tab).
- Shared maths used by the Dashboard too: `js/core/insights.js` (`monthTotals`, `runway`) and `js/core/money.js` (formatting and parsing).
