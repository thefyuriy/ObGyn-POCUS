# ObGyn POCUS Simulator v0.2: what it does and the numbers in it
The five open questions of v0.1 are settled from the literature (31 Dec 2026), below under "Settled from the literature"; sources are in SOURCES.md. Anything marked (tune) is still set by eye.

**Windows.** Before 13 weeks or not pregnant: suprapubic, right flank, transvaginal. From 16 weeks: the pregnant abdomen. Indicator on the left of the screen; transvaginal pictures open with the probe at the top; a button puts it at the bottom.

**Cases.** Not pregnant: normal, IUD, fibroid, thick endometrium, simple cyst, hemorrhagic cyst, enlarged ovary (torsion pattern). 5 to 12 weeks: normal, empty sac, embryo without cardiac activity, large empty sac, nothing seen, tubal ectopic, ectopic with free fluid, interstitial ectopic, twins, subchorionic hematoma, mole. 16 to 36 weeks: lie, placenta, fluid, heart rate. Free fluid none to large; bladder empty to full; uterus forward or back.

**The 16 views** (js/views.js): uterus sagittal and transverse through the abdomen; transvaginal sagittal and coronal; right and left ovary; gestational sac; embryo at its longest; Morison's pouch; lower uterus and cervix; placenta; deepest pocket; transthalamic head; abdomen; femur; four-chamber heart.

**Acquire.** Pass: needed structures visible outside shadow, plane within 25 degrees and level within 14 mm (tighter for fetal planes and the embryo). Two stars 12 degrees / 6 mm, three 6 degrees / 3 mm. A hint caps at two. Shown views do not count.

**Measure.** The number counts only on the right view. Tolerance: CRL 10 % or 1.5 mm; BPD 5 % or 2 mm (outer to inner); AC 6.5 % (two diameters); femur 8 % or 2 mm; pocket 15 % or 6 mm; endometrium 1.8 mm; heart rate 6 %. The larger of the two counts.

**Read.** Ten images: 4 early pregnancy, 1 right flank, 2 non-pregnant pelvis, 1 presentation, 1 placenta, 1 fluid. An item is offered only if the structures that decide the answer are visible in the picture.
- Definite intrauterine pregnancy: yolk sac or embryo in the uterus. Sac alone: probable.
- Early pregnancy loss: embryo 7 mm or more without cardiac activity, or sac 25 mm or more without an embryo.
- Ectopic: definite, because every ectopic offered shows a yolk sac or embryo. No pregnancy seen: pregnancy of unknown location, a holding label.
- Fluid (deepest pocket): low under 2 cm, normal 2 cm to under 8 cm, high 8 cm or more. Placenta: reaches or covers the os, under 2 cm, 2 cm or more.

**Settled from the literature (v0.2).**
1. Screen orientation: no worldwide standard. American teaching puts the probe at the top; many European units put it at the bottom. A randomized trial (60 students) found bottom slightly faster to learn on a simulator (4 against 5 attempts) with no clear carry-over to real equipment. Default top, button for bottom.
2. Loss: SRU 2024, 7 mm and 25 mm. NICE uses the same sizes but asks for a second opinion or a repeat scan at least 7 days later, and never diagnoses on size alone through the abdomen.
3. Early answers: SRU 2024 terms.
4. Fluid: the American joint parameter (AIUM, ACR, ACOG, SMFM, SRU). ISUOG differs only at the exact limits: 2.0 cm counts as low, 8.0 cm as normal. Placenta: RCOG 2026 (reaches or covers; under 20 mm). ISUOG's mid-trimester scan uses 15 mm to decide who needs a later scan, which is a follow-up rule, not the definition.
5. Tolerances: published 95 % limits between two observers, divided by the square root of 2 to give one person's own error (our arithmetic, assuming equal and independent errors). CRL 14.6 % gives 10; BPD 6.65 % (outer to outer) gives 5; AC 9.1 % gives 6.5; femur 11.1 % gives 8; endometrium 1.02 ± 0.82 mm between readers gives 1.8 mm. NO PUBLISHED BASIS: heart rate 6 %, the millimetre floors, and the pocket 15 %, which is deliberately tighter than the published ±52 % between observers because that would let a low pocket pass as normal.

**Limits.** Shapes are geometric. Fetal bone does not cast shadow. No Doppler. A transverse lie is offered only to 28 weeks. The 13 to 15 week gap is not modelled. Classic paint by default; Realistic on the Look button.
