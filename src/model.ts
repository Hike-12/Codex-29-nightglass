const h = 6.62607015e-34;
const c = 299792458;
const k = 1.380649e-23;
export const count = 1024;
export const opdStep = 0.5;
export const travel = (count * opdStep) / 4;
export const binSpacing = 10000 / (count * opdStep);
export const sourceTemperature = 1200;
export const band = [650, 4000] as const;

const samples = [
  { id: "open", name: "Open beam", bands: [] },
  {
    id: "oxide",
    name: "Oxide reference",
    bands: [
      [1100, 65, 1.9],
      [1550, 90, 0.58],
      [3400, 150, 1.05],
    ],
  },
  {
    id: "polymer",
    name: "Polymer reference",
    bands: [
      [1250, 65, 0.95],
      [1730, 53, 1.7],
      [2950, 86, 1.35],
    ],
  },
] as const;

export const cells = samples;

function planck(wavenumber: number) {
  const s = 100 * wavenumber;
  return (
    (2 * h * c * c * s ** 3) / Math.expm1((h * c * s) / (k * sourceTemperature))
  );
}

const source = Array.from(
  { length: Math.floor((band[1] - band[0]) / 5) + 1 },
  (_, index) => {
    const wavenumber = band[0] + index * 5;
    return { wavenumber, weight: planck(wavenumber) };
  },
);
const total = source.reduce((sum, point) => sum + point.weight, 0);

function solveSpectrum(signal: number[], dc: number) {
  const real = Array.from(
    signal,
    (value, index) =>
      (value - dc) * (0.5 - 0.5 * Math.cos((2 * Math.PI * index) / count)),
  );
  const imag = new Float64Array(count);
  for (let i = 1, j = 0; i < count; i++) {
    let bit = count >> 1;
    while (j & bit) {
      j ^= bit;
      bit >>= 1;
    }
    j ^= bit;
    if (i < j) [real[i], real[j]] = [real[j], real[i]];
  }
  for (let width = 2; width <= count; width *= 2) {
    for (let start = 0; start < count; start += width) {
      for (let offset = 0; offset < width / 2; offset++) {
        const angle = (-2 * Math.PI * offset) / width;
        const a = start + offset;
        const b = a + width / 2;
        const re = real[b] * Math.cos(angle) - imag[b] * Math.sin(angle);
        const im = real[b] * Math.sin(angle) + imag[b] * Math.cos(angle);
        real[b] = real[a] - re;
        imag[b] = imag[a] - im;
        real[a] += re;
        imag[a] += im;
      }
    }
  }
  return real
    .slice(0, count / 2)
    .map((re, index) => Math.hypot(re, imag[index]));
}

const scans = cells.map((cell) => {
  const weights = source.map(
    ({ wavenumber, weight }) =>
      weight *
      Math.exp(
        -cell.bands.reduce(
          (depth, [center, sigma, amplitude]) =>
            depth +
            amplitude * Math.exp(-0.5 * ((wavenumber - center) / sigma) ** 2),
          0,
        ),
      ),
  );
  const dc = weights.reduce((sum, weight) => sum + weight, 0) / (2 * total);
  const detector = (mirror: number) => {
    const opdCm = (2 * mirror) / 10000;
    const ac = source.reduce(
      (sum, { wavenumber }, index) =>
        sum + weights[index] * Math.cos(2 * Math.PI * wavenumber * opdCm),
      0,
    );
    return dc + ac / (2 * total);
  };
  const signal = Array.from({ length: count }, (_, index) =>
    detector(-travel + (index * opdStep) / 2),
  );
  return { detector, signal, fft: solveSpectrum(signal, dc) };
});

export const data = scans.map((scan) => ({
  ...scan,
  spectrum: scan.fft.flatMap((magnitude, index) => {
    const wavenumber = index * binSpacing;
    return wavenumber >= band[0] && wavenumber <= band[1]
      ? [{ wavenumber, transmission: magnitude / scans[0].fft[index] }]
      : [];
  }),
}));
