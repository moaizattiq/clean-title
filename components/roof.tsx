export type HouseType = "S" | "T" | "D";

/** The file calls them "Single Family", "Townhouse" and "Duplex". Anything else gets the single-family roof. */
export function houseType(name: unknown): HouseType {
  const text = String(name ?? "").toLowerCase();
  return text.includes("town") ? "T" : text.includes("duplex") ? "D" : "S";
}

/** A steady number for a text, so the same house always looks the same. */
export function seedOf(text: string): number {
  let seed = 7;
  for (const letter of text) seed = (seed * 31 + letter.charCodeAt(0)) % 9973;
  return seed;
}

const LIGHT = "#ffffff", MID = "#e3ebe5", SHADE = "#bccbc1", DARK = "#a3b6aa";

/** A house from above, lit from the top left, on a 40 by 40 lot. */
export function House({ type, seed }: { type: HouseType; seed: number }) {
  const tree = seed % 4;
  return (
    <>
      <path d="M25 27h5v13h-5z" fill="#dfe7e1" />
      <circle cx={tree % 2 ? 33.5 : 6} cy={tree > 1 ? 34 : 6} r={3.6} fill="#1f6136" />
      <circle cx={tree % 2 ? 32.7 : 5.2} cy={tree > 1 ? 33.2 : 5.2} r={2.1} fill="#2f7c49" />
      {type === "S" && (
        <>
          <path d="M10 12h23v20H10z" fill="#0c3b26" opacity="0.32" />
          <path d="M8 10h23l-7 10h-9z" fill={LIGHT} /><path d="M8 30h23l-7-10h-9z" fill={SHADE} />
          <path d="M8 10v20l7-10z" fill={MID} /><path d="M31 10v20l-7-10z" fill={DARK} />
        </>
      )}
      {type === "T" && (
        <>
          <path d="M8 13h27v17H8z" fill="#0c3b26" opacity="0.32" />
          {[6, 15, 24].map((x) => <g key={x}><path d={`M${x} 11h4.5v17H${x}z`} fill={LIGHT} /><path d={`M${x + 4.5} 11H${x + 9}v17h-4.5z`} fill={SHADE} /></g>)}
          <path d="M15 11v17M24 11v17" stroke="#7f978a" strokeWidth="0.9" />
        </>
      )}
      {type === "D" && (
        <>
          <path d="M9 11h24v21H9z" fill="#0c3b26" opacity="0.32" />
          <path d="M7 9h24v10H7z" fill={LIGHT} /><path d="M7 19h24v11H7z" fill={SHADE} />
          <path d="M19 9v21" stroke="#7f978a" strokeWidth="1.1" /><path d="M7 19h24" stroke="#d3ddd6" strokeWidth="0.8" />
          <path d="M11 12.5h3v3h-3zM24 12.5h3v3h-3z" fill={DARK} />
        </>
      )}
    </>
  );
}

/** A lot nobody can build on yet: the orange road-work sign. */
export function WorkSign() {
  return (
    <>
      <path d="m20 6 14 14-14 14L6 20Z" fill="#fff" />
      <path d="m20 9.8 10.2 10.2L20 30.2 9.8 20Z" fill="none" stroke="#12211a" strokeWidth="1.3" />
      <path d="M20 14.6v6.2M20 24v.2" stroke="#12211a" strokeWidth="2.7" strokeLinecap="round" />
    </>
  );
}
