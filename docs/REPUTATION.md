# Scry Reputation & Calibration Methodology (v1.0.0)

Scry refuses to collapse analyst credibility into a single uncalibrated win rate.

## Measured Dimensions
- **Brier Score:** $\text{BS} = \frac{1}{N}\sum_{i=1}^N (p_i - y_i)^2$ (0.00 = perfect, 0.25 = coin flip).
- **Expected Calibration Error (ECE):** Weighted gap between predicted probability and observed outcome frequency across 5 reliability buckets (`0-20%`, `20-40%`, `40-60%`, `60-80%`, `80-100%`).
- **Wilson 95% Confidence Interval:** Explicit uncertainty bounds for directional accuracy based on sample size.
- **Error Magnitudes:** MAE and MAPE for numeric target forecasts.
- **Invalidation Rate & Unresolved Count:** Displayed separately alongside resolved sample count.

## Anti-Gaming & Statistical Safeguards
- **Bayesian Shrinkage:** Credibility Score (`0..100`) blends 65% Brier Skill + 35% Calibration Accuracy using shrinkage weight $\frac{n}{n + 5}$ toward a 50 baseline so a 1/1 lucky forecast cannot outrank established analysts.
- **Qualification Tiers:** `provisional` (<3 resolved), `emerging` (3-9 resolved), `established` (≥10 resolved).
- **Deduplication & Immutability:** Duplicate forecasts on the same asset/type/target/window are blocked (`409`), and published failed forecasts cannot be deleted or silently edited.
