# Blind test

We wanted to know how the rules do on data they were not written for. Gemini wrote 100 messy rows for 60 made-up houses in six states, plus an answer key. It saw only the column names and the task in `tests/blind/TASK.md`, never our rules. The agent that wrote the rules never saw Gemini's file.

| Check | First score | After four approved changes |
| --- | --- | --- |
| Houses joined correctly | 49 of 60 | 53 of 60 |
| Right call on "ready" or "ask a person", for joined houses | 46 of 49 | 52 of 53 |
| Values right in houses we called ready | 159 of 160 | 189 of 190 |
| Wrong values let through | 0 | 0 |

The changes: read "$475k", read short state names like "Mich.", split a full address typed in one box, and reject only the row that is broken.

The second score is no longer blind, because we had seen the misses by then. The first one is the fair measure.

**Still missed on purpose:** misspelled street words ("Strret"), "Fourth" for "4th", cities that are two letters off ("Raliegh"), and swapped columns. The rules leave those as separate houses, or reject the row, because guessing could join two different homes.

`npm test` checks the score every time.
