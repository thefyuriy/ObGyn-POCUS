# ObGyn POCUS Simulator v0.1: what it does and the numbers in it
Everything here is a PROVISIONAL default until Yuriy rules on it.

**Windows.** Before 13 weeks or not pregnant: suprapubic, right flank, transvaginal. From 16 weeks: the pregnant abdomen. Indicator on the left of the screen; transvaginal pictures are drawn probe at the top.

**Cases.** Not pregnant: normal, IUD, fibroid, thick endometrium, simple cyst, hemorrhagic cyst, enlarged ovary (torsion pattern). 5 to 12 weeks: normal, empty sac, embryo without cardiac activity, large empty sac, nothing seen, tubal ectopic, ectopic with free fluid, interstitial ectopic, twins, subchorionic hematoma, mole. 16 to 36 weeks: lie, placenta, fluid, heart rate. Free fluid none to large; bladder empty to full; uterus forward or back.

**The 16 views** (js/views.js): uterus sagittal and transverse through the abdomen; transvaginal sagittal and coronal; right and left ovary; gestational sac; embryo at its longest; Morison's pouch; lower uterus and cervix; placenta; deepest pocket; transthalamic head; abdomen; femur; four-chamber heart.

**Acquire.** Pass: needed structures visible outside shadow, plane within 25 degrees and level within 14 mm (tighter for fetal planes and the embryo). Two stars 12 degrees / 6 mm, three 6 degrees / 3 mm. A hint caps at two. Shown views do not count.

**Measure.** The number counts only on the right view. Tolerance: CRL 8 % or 1.5 mm; BPD 5 % or 2 mm (outer to inner); AC 6 % (two diameters); femur 6 % or 2 mm; pocket 15 % or 6 mm; endometrium 15 % or 1.5 mm; heart rate 6 %.

**Read.** Ten images: 4 early pregnancy, 1 right flank, 2 non-pregnant pelvis, 1 presentation, 1 placenta, 1 fluid. An item is offered only if the structures that decide the answer are visible in the picture.
- Definite intrauterine pregnancy: yolk sac or embryo in the uterus. Sac alone: probable.
- Early pregnancy loss: embryo 7 mm or more without cardiac activity, or sac 25 mm or more without an embryo.
- Fluid: low under 2 cm, normal 2 to 8 cm, high over 8 cm (deepest pocket). Placenta: covers the os, within 2 cm, clear.

**Limits.** Shapes are geometric. Fetal bone does not cast shadow. No Doppler. A transverse lie is offered only to 28 weeks. The 13 to 15 week gap is not modelled. Classic paint by default; Realistic on the Look button.
