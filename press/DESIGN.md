# The Lightning Press

This is the second Nightglass exhibit, an invented electrostatic printing machine. A pneumatic crosshead lowers a positive stylus, paired switches connect a capacitor bank, and a surface discharge draws a Lichtenberg figure on a phosphor-backed glass plate. A cutaway exposes the switches and their moving contacts during the shot. The resulting print can be inspected face-on.

## Physical model and time

Two 2 nF capacitors in parallel share one potential. A 90 MΩ charging path gives a 0.36 s time constant. Voltage during charge is V = Vset (1 − exp(−t/RC)). Disconnect the charger at 2.4 s. At the closing instant the bank holds ½ CV² joules. The switch connects a simplified 12.5 kΩ equivalent load with a 50 µs time constant. The voltage is then V₀ exp(−t/RC), current is V/R and the released energy is the difference between the initial and remaining ½ CV². The live readouts and analog pointers use this same state.

The replay expands one microsecond of discharge into ten milliseconds. Seven time constants pass before the switch opens and the stylus returns. The short remaining tail drains through a bleed path. The controller sets an illustrative point gap in millimetres equal to half the numerical supply setting in kilovolts. A minimum-jerk trajectory limits end shock. This gap law and the image radius are exhibit calibrations. Surface branching is a seeded growth model, with its reach scaled by the pulse potential and its exposure by the released energy. Phosphor persistence makes the trace legible. A stopped image holds one instant in that model.

## Parts and coordinate plan

World units are millimetres. The base spans roughly 610 × 310 mm in x and y with the deck at z = 0. Positive y faces the controls, z points up. A single orthographic camera sees the long front, upper surfaces and right end. Both SVG planes and the discharge shader use its projection.

| Assembly         | Parts and mounts                                                                                                                                                                                                                                                                                  |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bed              | Six isolator soles, inset shoes, collars, steel pan, reveal, gasket, cast deck, recessed grooves, corner hold-downs and socket heads, perimeter rails, side vent slots and apron plates                                                                                                           |
| Recording bed    | Ground shoe, stepped bronze return, insulating shoulder, coolant band, bolted annular support, retaining screws, backing electrode, glass wafer and phosphor layer centered at x = 0, y = 17. The surface at z = 46 is the reference for the gap.                                                 |
| Capacitor stacks | A bank at either end of the bed. Each has a mounting casting, levelling pads, steel bottom flange, insulated pressure vessel, plated bands, ceramic sheds, collector, cap, terminals, hold-down rods, nuts, seats, and a top lead coupling.                                                       |
| Frame            | Two column pedestals and risers behind the plate, stepped collars, full-height ground posts, rear bridge, anchor fasteners, forward cantilever, parallel reinforcing flanges, underside guide and cylinder mounting plate                                                                         |
| Print head       | Cylinder, ribbed valve cap, end plate, packing gland, sealed telescoping rod, two sliding stabilizers, moving crosshead, electrode carrier, insulated nose, chuck, copper stylus and replaceable tungsten point. All three rod axes terminate at both faces.                                      |
| Pulse switches   | Two front relay chambers, each with an apron, side walls, back plate, fixed contacts, spring-return drive, plunger, insulated moving contact bridge, paired shoes, guides, lid, removable inspection shutters, trim, vents and recessed fasteners. Cutaway removes only the front skins and lids. |
| Measurement      | Recessed moving-coil instruments on the controls, graduated faces, lenses, bezels, bearings, center jewels and pointers for live quantities                                                                                                                                                       |
| Services         | Individually terminated curved high-voltage leads, strain-relief ferrules, pressure tubing, service connections and return pipes. Use the actual ends of the ports for the route vertices.                                                                                                        |

The paired switches occupy opposite ends of the near rail. The high leads loop above the banks into the crosshead. Lower service lines route outside the travel envelope. Bodies end at their fittings. The recorded shapes come directly from the plans, axial profiles and centerlines used to draw them.

### Section through the working parts

Each bank has 17 staggered metal electrodes and 16 gaps with a nominal relative permittivity of 25. The projected overlap of each pair of rounded foils is 45 × 46 − (4 − π) × 2² mm². Solve d = 16 ε₀ εᵣ A / 2 nF for the spacer thickness. The animation computes the total capacitance from the same area and thickness. Edge fields and stray capacitance are neglected. The stagger allows the two bus bars to land on alternate plates. The can splits on an axial plane so the inner stack stays in place.

The cylinder axis is (0, 17). The center piston travels from z = 340 down to 239 at the 50 kV setting. Its 118 mm rod runs from the crosshead to the underside of the piston, through the packing and between the two halves of the beam. The bore has 0.35 mm radial clearance to the piston ring. Four tie rods clamp the upper cylinder between flanges. The section removes the near halves of the barrel, leaving the moving piston and the far wall intact. The side stabilizers slide into separate guide barrels.

Two radial dogs hold the rim at 42° and 138°, midway between retaining screws. A shoe on each radial slide travels 14 mm from radii 134–144 to 120–130. It skims the z = 38 flange and clears the z = 40 seal. A base, vertical saddle, barrel, packing nut, wiper, sliding shank, toe, replaceable pad and fasteners make up each latch. The pressure sequence locks both shoes during charge, waits for the ram to return above the plate, then releases them.

## Operation and checks

Open `public/lightning-press.html` directly in a browser. Everything needed at runtime is inside that file. The first frame holds a discharge at 42 µs. Choose the firing voltage and press Space to make a new print. K pauses or resumes the replay, C toggles the cutaway, and 0 restores the original camera. In reduced motion, firing advances directly to a still exposure and the play button steps between phases.

At 100% zoom, drag the silver crosshead up or down to move it through its physical travel. A bisection search finds the matching time on the minimum-jerk trajectory. Before a discharge it follows the approach, and after a discharge it follows the return. The cycle scrubber covers the entire replay. Dragging on the current trace selects a single microsecond within the pulse.

Zoom with the wheel, pinch, or plus and minus keys. Pan by dragging or using the arrow keys with the stage focused. The cutaway removes the two front tie rods with their half-flange. The glass, post guides and far cylinder wall stay in place. View print shows the same tree the shader samples. Saving it writes a standalone SVG, including the selected exposure and released energy.

## Rebuilding and verification

The self-contained HTML is generated with the MIT-licensed Anatomy kit at revision `1482e8469b0a9e0d8cc18ea2740a01423d29ae80`. Point `ANATOMY_DIR` at that checkout and run `node press/build.mjs --audit`. The build solves painter order from the real surfaces, samples actuator travel, checks the covered and exposed configurations and verifies physical supports. The same file runs from disk and on the web.

The assembled press has 703 recorded solids. Removing the covers leaves 646. Both configurations keep the same ten routed lines. The solver samples the actuator paths at 60 Hz at 50, 96 and 120 kV, adds the exact end stops, then merges identical positions. A single painter order must satisfy every sampled front-to-back constraint.

The exhibit shares Nightglass’s warm paper, serif titles and dark playback controls. The thumbnail uses the same branch paths and exposure mask as the SVG fallback. The chart is a second scrubber for the discharge interval. Zooming hides its controls so they cannot intercept a drag across the magnified press.

Use `node press/build.mjs --draft` for a coarse temporary preview or append `--light` for a white proof. Both paths print the temporary file location. Only the production build writes to `public`. After rebuilding, run `npm run build` before `npm run test:e2e` so that Chrome exercises the current copy in `dist`. The tests also open the standalone file with the network disconnected and compare its needles, moving parts and readouts with the model.

## References

- [American Physical Society on positive surface figures](https://www.aps.org/apsnews/2012/11/november-1777-discovery-lichtenberg-figures)
- [OpenStax on RC charge and discharge](https://openstax.org/books/university-physics-volume-2/pages/10-5-rc-circuits)
- [Anatomy geometry and verification toolkit](https://github.com/wheresryan22/anatomy)
