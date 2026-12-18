const materials = {
  // far shadow, shadow, middle, light, upper face, fine edge, bright edge
  rubber: "070a0e 0e1218 181d23 252c33 333b42 3b434d 7b8b95",
  gun: "111721 1c2430 263241 3a4959 4a5869 63768b 9baaba",
  iron: "19212c 242e3a 354352 4a5967 566677 7b8c9c b2c2d1",
  alloy: "27303e 495767 758596 9aabbb c1cdd4 8d9ead e3ecf0",
  chrome: "383e4b 667b91 aabcd1 dae9ee ebf9ff c9d6dc ffffff",
  ivory: "676760 96988f c2c3b6 e4e2d3 f4f3e6 bcbcaf fffef6",
  brass: "503423 875839 b88658 d8ad79 eed2a0 bd9368 ffe4b9",
  copper: "4a251c 834029 ba603b dd8658 fbb285 b46442 ffce9c",
  cord: "0d131c 16202a 273341 3f5265 53677a 657487 9eacb8",
  glass: "050914 051424 102c42 174462 07172b 275072 8bc2da",
  mica: "111416 1c2e32 30494c 52686a 869491 779295 aabcd2",
};
export function surfaces() {
  return Object.entries(materials)
    .map(([name, tones]) => {
      const [a, b, c, d, e, m, h] = tones.split(" ").map((s) => "#" + s);
      return `.${name}{
      --anatomy-paper:${a};--anatomy-shade-0:${a};--anatomy-shade-1:${b};
      --anatomy-shade-2:${c};--anatomy-shade-3:${d};--anatomy-top:${e};
      --anatomy-hi:${h};--anatomy-mid:${m};--anatomy-lo:${b};--anatomy-faint:${a};--anatomy-dot:${h}
    }`;
    })
    .join("\n");
}
