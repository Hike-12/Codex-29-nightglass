# Nightglass

Nightglass is an Epic-scale walk-up Fourier-transform infrared spectrometer. A gantry shifts one mirror through a fraction of a millimetre. Two copies of the same infrared beam reunite at a detector, where they reinforce or cancel by different amounts at each wavelength. Recovering those wavelengths from a single changing detector signal is the exhibit.

## Model

- A 1200 K ideal silicon-carbide emitter sets the spectral envelope. Evaluate Planck radiance per unit wavenumber, `B(s) = 2 h c² s³ / expm1(h c s / k T)`, with SI constants from NIST and `s` in inverse metres. Use relative intensity after normalization.
- The three reference cells are simulated optical samples. Open beam has unit transmission. Oxide reference has Gaussian optical-depth bands at 1100, 1550, and 3400 cm⁻¹. Polymer reference has bands at 1250, 1730, and 2950 cm⁻¹. The sample is an illustrative standard and its bands are modeled inputs. Use `exp(-opticalDepth)` for transmission.
- An ideal 50:50 beamsplitter and two unit-reflectance mirrors produce `I(d) = 0.5 Σ w(s) [1 + cos(2πsd)] / Σ wSource(s)`. With mirror displacement `x`, optical path difference `d = 2x`. The detector is normalized against the unobstructed beam at zero path difference. A moving mirror therefore changes detector power without changing the input spectrum.
- Acquire 1024 samples at 0.5 µm OPD intervals, centered at zero. This gives a 10,000 cm⁻¹ Nyquist limit and 19.53125 cm⁻¹ FFT bin spacing. The physical mirror travel is about ±128 µm. Remove the modeled DC offset, apply a Hann window, and transform the detector samples. Material transmission is the magnitude ratio against an identically processed open-beam reference. Limit the plotted instrument band to 650–4000 cm⁻¹. Bin spacing and optical resolution are different quantities.
- Continuous detector power, mirror position, the two traces, and shader strength share this model. Playback takes about seven seconds for readability. Mirror travel in the picture is exaggerated. Green light shows the route of invisible infrared.

## Parts manifest

| Assembly           | Parts                                                                                                                                                                                                                                                          |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Granite bench      | Foundation, eight leveling feet with upper shoes and rubber soles, four corner gussets, two longitudinal steel stringers, five steel crossmembers, six recessed tabletop plates, three banks of threaded hole inserts, an edge ruler strip and its index marks |
| Source             | Mounting bed, two risers, ceramic cavity barrel, six cooling fins, rear electrical cap, front centering flange, eight flange fasteners, two aperture rings, SiC emitting disk                                                                                  |
| Beamsplitter       | Mounting bed, two steel towers, two diagonal braces, rotating three-sided carrier frame with upper and lower bars, ZnSe optic, pivot spindle, two pivot collars and flange fasteners                                                                           |
| Fixed arm          | Rail platform, two guide channels, two end plates, upright, paired ribs, mirror cell, eight clamp bolts, retaining ring, optical face                                                                                                                          |
| Scanning arm       | Rail platform, two guides, four cross ties, four end-stop blocks, belt, rear drive housing, stepper barrel and fins, lead screw, four bearing shoes, bridge plate, paired uprights, mirror cell, clamp bolts, retaining ring and optical face                  |
| Reference cassette | Two floor supports, hinge spindle, six rotor spokes, circular rim, three holders on radial mounts, three optical windows and six locking caps                                                                                                                  |
| Detector           | Mounting bed, foot blocks, cooled housing and its segmented lid, cooling fins, rear readout block, lens stack, flange fasteners and sensor face                                                                                                                |
| Service envelope   | Four removable lift-off shrouds with ribs, seams, and corner catches. Open inspection spreads the shrouds away from their mounts and tilts the front cover. The cassette and scanning mirror remain operable.                                                  |

## World and drawing

The optical table occupies x = −235…235, y = −192…192. The floor lies in x/y and z points up. Light leaves the source aperture at (−127, 0, 93) and travels through the splitter at (0, 0, 93) toward the fixed mirror at (0, 154, 93) and the moving mirror nominally at (154, 0, 93). The recombined signal traverses a reference window centered at (0, −95, 93) and lands on the detector at (0, −119, 93). The camera sits toward +x and −y at an elevation near 30 degrees. Geometry uses four-tone painted facets with pale granite, enamel housings, dark tool steel, copper fins and bronze collars. The optical path is the sole luminous subject.

The WebGL overlay receives projected world anchors from the same camera. The beam plane sits above the rear SVG and under the front SVG, with housings and receiving optics masking the appropriate ends. A thinner SVG beam is available when WebGL is disabled. The mirror translates in world space. The cassette rotates about its spindle, and the plate carrier and front shroud rotate about their hinges in inspection mode. Displacing geometry changes its projection and paint order.

## Interaction

- Run scan moves through the full mirror travel, exposes detector samples as they are taken, and resolves a spectrum at completion. Pause preserves scan position. A native slider provides equivalent manual and keyboard control.
- Choose an open beam, oxide reference, or polymer reference. The cassette rotates to the selected window and the modeled transmission changes with the selection. The signal view shows the interferogram and the spectrum view shows the transformed scan and material percent transmission.
- Inspect toggles the exploded assembly. Stage labels identify the assemblies while the nearby readouts retain the optical model values. Reset returns to the studio view and zero path difference.
- Reduced motion uses immediate state changes and completes a requested scan in a single step. The stage pauses animation offscreen. The surrounding interface uses a paper-colored catalog layout, system display type, restrained rules and a dark instrument panel with large live values.

## References

- [Columbia University FTIR lab](https://www.columbia.edu/cu/chemistry/ugrad/hssp/EXP_7.html)
- [NIST SI defining constants](https://www.nist.gov/pml/special-publication-330/sp-330-section-2)
- [Illuminating Engineering Society Planck radiation law](https://ies.org/definitions/planck-radiation-law/)
