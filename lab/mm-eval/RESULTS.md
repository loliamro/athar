# Missing Minutes: evaluation (15 Dec 2026)

**Synthetic, fictional scenarios written by the team. This is not real-world or clinical validation.**

The pipeline is in `app/emergency/mm.js`. The models run in the browser through transformers.js 4.3.2:

| Model | Licence |
|---|---|
| `Xenova/multilingual-e5-small` (q8) | MIT |
| `Xenova/mDeBERTa-v3-base-xnli-multilingual-nli-2mil7` (q8) | MIT |

**Baseline.** The same pipeline (times, negation, landmarks, merging, conflicts, missing fields), with one difference: a keyword list replaces the model. The keyword lists were written *after reading the first set*, so on that set they have an unfair advantage.

## How it was run

1. **Tuning set (S1 to S4).** Thresholds and example phrasings were tuned on these only.
2. **First held-out set (S5 to S10).** Looking at its errors uncovered two bugs in the rules, both fixed:
   - "about 15 minutes ago" was read as 15:00
   - Arabic prefixes stopped a landmark from matching ("للمخزن")

   Because it was used to find bugs, this set is no longer clean.
3. **Unseen set (U1 to U6).** Written after both systems were frozen, with new wording, and run once.

## Results

| Set | System | Event P | Event R | Event F1 | Times correct | Order agreement | Conflicts found | False alarms | Missing fields exact | Lines without a source |
|---|---|---|---|---|---|---|---|---|---|---|
| S5 to S10 | Keyword baseline | 1.00 | 1.00 | 1.00 | 0.96 | 1.00 | 1/2 | 0 | 0.83 | 0/25 |
| S5 to S10 | AI (embeddings) | 0.96 | 0.92 | 0.94 | 0.96 | 1.00 | 1/2 | 0 | 0.67 | 0/24 |
| **U1 to U6 (unseen)** | Keyword baseline | 0.47 | 0.43 | **0.45** | 1.00 | n/a | 2/3 | 1 | 0.17 | 0/22 |
| **U1 to U6 (unseen)** | AI (embeddings) | 0.73 | 0.52 | **0.61** | 1.00 | n/a | 0/3 | 0 | 0.17 | 0/15 |

Adding the contradiction model (mDeBERTa NLI) changed none of these numbers. It also added a 339 MB download and about 1 s per case, so it is **off by default** and offered as an optional deep check.

## What this shows, honestly

- **The AI is more robust to new wording than keyword rules (0.61 against 0.45 F1 on unseen text), but it still misses about half the events phrased in ways it has not seen.** It needs more examples per event type, or a larger multilingual model, before anyone relies on it.
- **Nothing in a handover is unsupported.** Every line comes from an extracted statement and lists the witness sentences behind it. The handover is composed from these records, not generated freely.
- **Conflicts.** Place conflicts depend on the farm's named landmarks. "Did or did not" conflicts depend on negation. Both systems miss conflicts phrased in unfamiliar ways.
- **Known model errors:**
  - "خزان الماي" (the water tank) is read as "gave water"
  - sentences that report two things are given only one type
  - "I saw her fall" is read as "found"
- **Latency:** about 0.1 to 0.6 s per case after the models load (about 10 s on a laptop, longer on a phone).

## Running it

1. Start the server: `node scripts/serve.mjs 8765`
2. Open `lab/mm-eval/index.html`. Add `?local=1` to load the models from `./models-local`, and `&set=scenarios-unseen` for the unseen set.
3. To run it in Edge and print the scores: `node scripts/mm-eval.mjs out.json [scenarios-unseen]`
