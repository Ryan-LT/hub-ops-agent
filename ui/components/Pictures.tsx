import { motion } from "motion/react";
import { useShow } from "./Frame";

/** The drawings on the opening page: one flat style, and the colours the 3D floor uses. */
const KRAFT = "var(--color-kraft)", INK = "var(--color-ink)", LINE = "#d9d9de", TAPE = "#f3e3c8", GREEN = "var(--color-code)", RED = "var(--color-stop)";

export const Parcel = ({ x = 0, y = 0, s = 30 }: { x?: number; y?: number; s?: number }) => (
  <g transform={`translate(${x} ${y})`}><rect width={s} height={s} rx={s * 0.12} fill={KRAFT} /><rect x={s * 0.4} width={s * 0.2} height={s} fill={TAPE} /></g>
);

/** A shipper on a motorbike, 200 wide, wheels on the ground at y = 170. `load`: how many boxes are on the back. */
export const Bike = ({ load = 1 }: { load?: number }) => (
  <g>
    {Array.from({ length: load }, (_, i) => <Parcel key={i} x={14 + (i % 2) * 4} y={56 - i * 44} s={44} />)}
    <path d="M12 100h52" stroke={INK} strokeWidth="6" strokeLinecap="round" />
    <path d="M16 142q0-36 34-36h50q8 0 10 8l5 20h16l15-58h12l9 40q17 5 21 24h-18q-6-11-17-9l-6 13q-3 8-12 8H74q-3-22-25-22-20 0-25 14z" fill={INK} />
    <path d="M150 78l-13-8" stroke={INK} strokeWidth="6" strokeLinecap="round" />
    {[48, 164].map((x) => <g key={x}><circle cx={x} cy="147" r="19" fill="#fff" stroke={INK} strokeWidth="8" /><circle cx={x} cy="147" r="4" fill={INK} /></g>)}
    <path d="M96 100l26 6 2 26h12" fill="none" stroke="#4a4a50" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M106 58L95 92" stroke={GREEN} strokeWidth="30" strokeLinecap="round" />
    <path d="M110 60l10 18 20-6" fill="none" stroke={GREEN} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="112" cy="24" r="17" fill={GREEN} /><path d="M113 24h17a17 17 0 0 1-6 13h-11z" fill="#f1d3b3" />
  </g>
);

const Hub = () => (
  <g>
    <rect x="10" y="16" width="220" height="154" fill="#fff" stroke={LINE} strokeWidth="2" />
    <rect width="240" height="18" rx="4" fill="#3a3a3f" />
    <text x="70" y="58" textAnchor="middle" fontSize="25" fontWeight="700" letterSpacing="2" fill={INK}>HUB</text>
    <rect x="28" y="74" width="84" height="96" fill="#e3e3e8" />
    {[88, 102, 116, 130, 144, 158].map((y) => <path key={y} d={`M28 ${y}h84`} stroke="#cfcfd5" strokeWidth="2" />)}
    <Parcel x={134} y={134} s={36} /><Parcel x={174} y={134} s={36} /><Parcel x={154} y={96} s={36} />
  </g>
);

const Phone = () => (
  <g>
    <rect width="96" height="170" rx="15" fill={INK} /><rect x="7" y="7" width="82" height="156" rx="9" fill="#fff" />
    <rect x="17" y="24" width="62" height="58" rx="7" fill="#f2f2f4" /><Parcel x={32} y={37} s={32} />
    <rect x="17" y="92" width="50" height="6" rx="3" fill={LINE} /><rect x="17" y="105" width="34" height="6" rx="3" fill={LINE} />
    <rect x="17" y="126" width="62" height="22" rx="11" fill={INK} /><path d="M39 137l6 6 12-12" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
  </g>
);

const House = () => (
  <g>
    <path d="M10 74L95 10l85 64z" fill="#3a3a3f" strokeLinejoin="round" stroke="#3a3a3f" strokeWidth="8" />
    <rect x="22" y="74" width="146" height="96" fill="#fff" stroke={LINE} strokeWidth="2" />
    <rect x="42" y="98" width="42" height="72" rx="3" fill="#8f8f96" /><circle cx="76" cy="136" r="3" fill="#fff" />
    <rect x="106" y="94" width="42" height="34" rx="3" fill="#dfe8f1" /><path d="M127 94v34m-21-17h42" stroke="#fff" strokeWidth="3" />
    <Parcel x={92} y={140} s={30} />
  </g>
);

/** From the order to the door, one stop at a time. Four equal columns, so the words below line up with the drawings. */
export function Journey({ company, label }: { company: string; label: string }) {
  const show = useShow();
  const stop = (i: number) => show(i, false); // an outline cannot be drawn on part of a drawing: the words under it carry it
  return (
    <svg viewBox="0 0 1200 262" className="w-full" role="img" aria-label={label}>
      <g className={stop(1)}>
        <rect x="306" y="6" width="588" height="250" rx="22" fill="var(--color-wash)" />
        <text x="600" y="38" textAnchor="middle" fontSize="20" fontWeight="600" fill="var(--color-soft)">{company}</text>
      </g>
      <path d="M40 238H1160" stroke={LINE} strokeWidth="4" strokeLinecap="round" />
      <motion.path d="M46 247H1130" stroke="#b9b9c0" strokeWidth="3" strokeDasharray="14 14" animate={{ x: [0, 28] }} transition={{ duration: 1.1, ease: "linear", repeat: Infinity }} />
      <g transform="translate(102 68)"><Phone /></g>
      <g className={stop(1)}>
        <motion.g animate={{ x: [0, 104], opacity: [0, 1, 1, 0] }} transition={{ duration: 2.4, ease: "easeInOut", repeat: Infinity, repeatDelay: 0.5 }}><Parcel x={208} y={206} s={30} /></motion.g>
        <g transform="translate(330 68)"><Hub /></g>
      </g>
      <g className={stop(2)}><motion.g animate={{ x: [-34, 34], y: [0, -1.5, 0, -1.5, 0] }} transition={{ duration: 3.4, ease: "easeInOut", repeat: Infinity, repeatType: "reverse" }}><g transform="translate(656 70)"><Bike /></g></motion.g></g>
      <g className={stop(3)}><g transform="translate(955 68)"><House /></g></g>
      {[296, 610, 918].map((x, i) => <path key={x} className={stop(i + 1)} d={`M${x} 142l13 13-13 13`} fill="none" stroke="#9a9aa1" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />)}
    </svg>
  );
}

const PICTURES = {
  trip: <g transform="translate(6 12) scale(0.54)"><Bike /></g>,
  fine: <><circle cx="60" cy="56" r="38" fill="#fff" stroke={RED} strokeWidth="6" /><path d="M42 56h36" stroke={RED} strokeWidth="8" strokeLinecap="round" /></>,
  more: <><Parcel x={14} y={64} s={36} /><Parcel x={54} y={64} s={36} /><Parcel x={34} y={24} s={36} /><path d="M98 20v26m-13-13h26" stroke={RED} strokeWidth="7" strokeLinecap="round" /></>,
  short: <>{[14, 48, 82].map((x, i) => <g key={x} transform={`translate(${x} 22)`} {...(i < 2 ? { fill: GREEN } : { fill: "none", stroke: RED, strokeWidth: 2.5, strokeDasharray: "5 4" })}><circle cx="13" cy="13" r="11" /><path d="M0 74V46a13 13 0 0 1 26 0v28z" /></g>)}</>,
  loaded: <g transform="translate(8 34) scale(0.41)"><Bike load={3} /></g>,
  late: <><circle cx="60" cy="56" r="38" fill="#fff" stroke={INK} strokeWidth="6" /><path d="M60 56V18a38 38 0 0 1 33 57z" fill={RED} opacity="0.28" /><path d="M60 32v24l17 12" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /></>,
  leave: <><rect x="66" y="16" width="42" height="80" rx="3" fill="#e3e3e8" /><path d="M66 16l26 10v78l-26-8z" fill="#8f8f96" /><g transform="translate(10 22)" fill={GREEN} opacity="0.45"><circle cx="13" cy="13" r="11" /><path d="M0 74V46a13 13 0 0 1 26 0v28z" /></g><path d="M40 60h18m-7-8 8 8-8 8" fill="none" stroke={RED} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /></>,
};
export type PictureName = keyof typeof PICTURES;
export const Picture = ({ name, className }: { name: PictureName; className?: string }) => <svg viewBox="0 0 120 112" aria-hidden className={className}>{PICTURES[name]}</svg>;
