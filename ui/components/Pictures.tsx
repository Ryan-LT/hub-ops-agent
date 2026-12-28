import { motion } from "motion/react";
import { STOPS } from "@/lib/problem";
import { after, useShow } from "./Frame";

/** The drawings on the opening page: one flat style, and the colours the 3D floor uses. */
const KRAFT = "#c8955a", INK = "#10203a", LINE = "#d4dbe5", TAPE = "#f3e3c8", GREEN = "#11764a", RED = "#c9242d", SLATE = "#8492a8"; // the same on a dark slide

export const Parcel = ({ x = 0, y = 0, s = 30 }: { x?: number; y?: number; s?: number }) => (
  <g transform={`translate(${x} ${y})`}><rect width={s} height={s} rx={s * 0.07} fill={KRAFT} /><path d={`M0 ${s * 0.82}h${s}v${s * 0.11}q0 ${s * 0.07} ${-s * 0.07} ${s * 0.07}h${-s * 0.86}q${-s * 0.07} 0 ${-s * 0.07} ${-s * 0.07}z`} fill="#a87640" /><rect x={s * 0.4} width={s * 0.2} height={s} fill={TAPE} /><rect x={s * 0.68} y={s * 0.56} width={s * 0.22} height={s * 0.15} fill="#fff" opacity="0.85" /></g>
);

/** A shipper on a motorbike, 200 wide, wheels on the ground at y = 170. `load`: how many boxes are on the back. */
export const Bike = ({ load = 1 }: { load?: number }) => (
  <g>
    {Array.from({ length: load }, (_, i) => <Parcel key={i} x={14 + (i % 2) * 4} y={56 - i * 44} s={44} />)}
    <path d="M12 100h52" stroke={INK} strokeWidth="6" strokeLinecap="round" />
    <path d="M16 142q0-36 34-36h50q8 0 10 8l5 20h16l15-58h12l9 40q17 5 21 24h-18q-6-11-17-9l-6 13q-3 8-12 8H74q-3-22-25-22-20 0-25 14z" fill={INK} />
    <path d="M150 78l-13-8" stroke={INK} strokeWidth="6" strokeLinecap="round" />
    {[48, 164].map((x) => <g key={x}><circle cx={x} cy="147" r="19" fill="#fff" stroke={INK} strokeWidth="8" /><circle cx={x} cy="147" r="4" fill={INK} /></g>)}
    <path d="M96 100l26 6 2 26h12" fill="none" stroke="#33435e" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M106 58L95 92" stroke={GREEN} strokeWidth="30" strokeLinecap="round" />
    <path d="M110 60l10 18 20-6" fill="none" stroke={GREEN} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="112" cy="24" r="17" fill={GREEN} /><path d="M113 24h17a17 17 0 0 1-6 13h-11z" fill="#f1d3b3" />
  </g>
);

const Hub = () => (
  <g>
    <rect x="8" y="14" width="244" height="156" fill="#f7f9fc" stroke={LINE} strokeWidth="2" /><rect x="206" y="14" width="46" height="156" fill="#e6ebf2" />
    <rect y="0" width="260" height="20" rx="3" fill={INK} />
    <rect x="22" y="32" width="100" height="32" rx="4" fill={INK} /><text x="72" y="55" textAnchor="middle" fontSize="21" fontWeight="700" letterSpacing="2" fill="#fff">HUB</text>
    <rect x="22" y="76" width="100" height="94" fill="#c3ccd9" />
    {[90, 104, 118, 132, 146, 160].map((y) => <path key={y} d={`M22 ${y}h100`} stroke="#aab5c5" strokeWidth="2" />)}
    <path d="M136 98h106M136 170V90M242 170V90" stroke={SLATE} strokeWidth="5" strokeLinecap="round" /><path d="M136 134h106" stroke={SLATE} strokeWidth="5" />
    <Parcel x={145} y={66} s={30} /><Parcel x={181} y={66} s={30} /><Parcel x={163} y={104} s={28} /><Parcel x={202} y={104} s={28} /><Parcel x={144} y={138} s={32} /><Parcel x={182} y={138} s={32} />
  </g>
);

const Phone = () => (
  <g>
    <rect width="102" height="184" rx="17" fill={INK} /><rect x="6" y="6" width="90" height="172" rx="12" fill="#fff" /><rect x="37" y="11" width="28" height="7" rx="3.5" fill={INK} />
    <rect x="16" y="28" width="70" height="64" rx="7" fill="#eef1f6" /><Parcel x={33} y={42} s={36} />
    <rect x="16" y="102" width="54" height="7" rx="3.5" fill={SLATE} /><rect x="16" y="116" width="36" height="6" rx="3" fill={LINE} />
    <rect x="16" y="138" width="70" height="25" rx="7" fill={GREEN} /><path d="M41 150.500l7 7 13-13" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
  </g>
);

const House = () => (
  <g>
    <rect x="22" y="72" width="156" height="98" fill="#f7f9fc" stroke={LINE} strokeWidth="2" /><rect x="22" y="72" width="156" height="12" fill="#dfe5ee" />
    <path d="M8 76L100 10l92 66z" fill={INK} stroke={INK} strokeWidth="7" strokeLinejoin="round" />
    <rect x="42" y="98" width="42" height="72" rx="2" fill={SLATE} /><rect x="48" y="105" width="30" height="24" rx="2" fill="#a5b1c3" /><circle cx="77" cy="138" r="3" fill="#fff" />
    <rect x="108" y="98" width="50" height="34" rx="2" fill="#cfe0f3" /><path d="M133 98v34m-25-17h50" stroke="#fff" strokeWidth="3.500" />
    <Parcel x={94} y={138} s={32} />
  </g>
);

const CITY = [[-320, 120], [-250, 170], [-170, 96], [-90, 200], [-30, 140], [60, 178], [130, 110], [210, 210], [290, 150], [380, 186], [450, 120], [540, 200], [610, 146], [700, 176], [780, 104], [850, 214], [920, 150], [1010, 190], [1080, 118], [1160, 206], [1230, 134], [1310, 180], [1400, 110], [1470, 160]];
/** From the order to the door, one stop at a time. Four equal columns, so the words below line up with the drawings. The street runs on past both edges of the slide. */
export function Journey({ company, label }: { company: string; label: string }) {
  const show = useShow();
  const stop = (i: number) => show(STOPS[i].click, false); // an outline cannot be drawn on part of a drawing: the words under it carry it
  return (
    <svg viewBox="0 0 1200 316" className="w-full overflow-visible" role="img" aria-label={label}>
      {CITY.map(([x, h], i) => <rect key={x} x={x} y={272 - h} width={i % 3 ? 62 : 78} height={h} fill={i % 2 ? "#e9edf3" : "#f1f4f8"} />)}
      <g className={`go-lift ${stop(1)}`}>
        <rect x="292" y="4" width="616" height="268" rx="14" fill="#fff" stroke={INK} strokeWidth="2.500" />
        <text x="600" y="38" textAnchor="middle" fontSize="21" fontWeight="700" fill={INK}>{company}</text>
      </g>
      <rect x="-900" y="272" width="3000" height="40" fill="#33435e" /><rect x="-900" y="272" width="3000" height="5" fill="#8492a8" />
      <motion.path d="M-900 294H2100" stroke="#fff" strokeOpacity="0.75" strokeWidth="3" strokeDasharray="26 22" animate={{ x: [0, 48] }} transition={{ duration: 1.6, ease: "linear", repeat: Infinity }} />
      <g className="go-rise"><g transform="translate(94 68) scale(1.1)"><Phone /></g></g>
      <g className={stop(1)}>
        <motion.g animate={{ x: [0, 92], opacity: [0, 1, 1, 0] }} transition={{ duration: 2.4, ease: "easeInOut", repeat: Infinity, repeatDelay: 0.5 }}><Parcel x={214} y={236} s={34} /></motion.g>
        <g className="go-lift" style={after(200)}><g transform="translate(320 95) scale(1.04)"><Hub /></g></g>
      </g>
      <g className={`go-ride ${stop(2)}`} style={after(550)}><motion.g animate={{ x: [-20, 20], y: [0, -1.5, 0, -1.5, 0] }} transition={{ duration: 3.4, ease: "easeInOut", repeat: Infinity, repeatType: "reverse" }}><g transform="translate(638 74) scale(1.16)"><Bike /></g></motion.g></g>
      <g className={`go-lift ${stop(3)}`}><g transform="translate(945 85) scale(1.1)"><House /></g></g>
    </svg>
  );
}

const PICTURES = {
  trip: <g transform="translate(6 12) scale(0.54)"><Bike /></g>,
  fine: <><circle cx="60" cy="56" r="38" fill="#fff" stroke={RED} strokeWidth="6" /><path d="M42 56h36" stroke={RED} strokeWidth="8" strokeLinecap="round" /></>,
  more: <><Parcel x={14} y={64} s={36} /><Parcel x={54} y={64} s={36} /><Parcel x={34} y={24} s={36} /><path d="M98 20v26m-13-13h26" stroke={RED} strokeWidth="7" strokeLinecap="round" /></>,
  short: <>{[14, 48, 82].map((x, i) => <g key={x} transform={`translate(${x} 22)`} {...(i < 2 ? { fill: GREEN } : { fill: "none", stroke: RED, strokeWidth: 2.5, strokeDasharray: "5 4" })}><circle cx="13" cy="13" r="11" /><path d="M0 74V46a13 13 0 0 1 26 0v28z" /></g>)}</>,
  loaded: <g transform="translate(10 22) scale(0.5)"><Bike load={3} /></g>,
  late: <><circle cx="60" cy="56" r="38" fill="#fff" stroke={INK} strokeWidth="6" /><path d="M60 56V18a38 38 0 0 1 33 57z" fill={RED} opacity="0.28" /><path d="M60 32v24l17 12" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /></>,
  leave: <><rect x="66" y="16" width="42" height="80" rx="3" fill="#dfe5ee" /><path d="M66 16l26 10v78l-26-8z" fill={SLATE} /><g transform="translate(10 22)" fill={GREEN} opacity="0.45"><circle cx="13" cy="13" r="11" /><path d="M0 74V46a13 13 0 0 1 26 0v28z" /></g><path d="M40 60h18m-7-8 8 8-8 8" fill="none" stroke={RED} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /></>,
};
export type PictureName = keyof typeof PICTURES;
export const Picture = ({ name, className }: { name: PictureName; className?: string }) => <svg viewBox="0 0 120 112" aria-hidden className={className}>{PICTURES[name]}</svg>;

const Sheet = ({ x, y, on = -1 }: { x: number; y: number; on?: number }) => ( // a file with five lines, 84 × 108
  <g transform={`translate(${x} ${y})`}>
    <rect width="84" height="108" rx="8" fill="#fff" stroke={LINE} strokeWidth="2" />
    {[0, 1, 2, 3, 4].map((i) => <rect key={i} x="12" y={16 + i * 17} width={i % 2 ? 46 : 60} height="8" rx="4" fill={i === on ? GREEN : LINE} />)}
  </g>
);
const Tick = ({ x, y }: { x: number; y: number }) => <g transform={`translate(${x} ${y})`}><circle r="17" fill={GREEN} /><path d="M-7 0l5 6L8-6" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" /></g>;

/** What the business asks for, one drawing each. */
const SCENES = {
  // there is still time left before the deadline
  warn: <>
    <circle cx="112" cy="104" r="74" fill="#fff" stroke={INK} strokeWidth="9" />
    <path className="go-fade" style={after(900)} d="M112 104V42a62 62 0 0 1 62 62z" fill={GREEN} fillOpacity="0.22" />
    {[0, 90, 180, 270].map((a) => <path key={a} d="M112 40v9" stroke={SLATE} strokeWidth="5" strokeLinecap="round" transform={`rotate(${a} 112 104)`} />)}
    <path d="M112 104V58" stroke={INK} strokeWidth="8" strokeLinecap="round" /><path className="go-sweep origin-[112px_104px]" style={after(350)} d="M112 104h50" stroke={RED} strokeWidth="6" strokeLinecap="round" /><circle cx="112" cy="104" r="8" fill={INK} />
    <g className="go-pop" style={after(1000)}><g transform="translate(188 44)"><circle r="32" fill={GREEN} /><path d="M-14 9q5-5 5-15a9 9 0 0 1 18 0q0 10 5 15z" fill="#fff" /><path d="M-5 14a5 5 0 0 0 10 0z" fill="#fff" /></g></g>
  </>,
  // the causes in order, the first one to act on
  why: <>
    {(["short", "late", "leave"] as const).map((name, i) => (
      <g key={name} className="go-rise" style={after(350 + i * 170)}><g transform={`translate(20 ${8 + i * 64})`}>
        <rect width="200" height="56" rx="12" fill="#fff" stroke={i ? LINE : GREEN} strokeWidth={i ? 2 : 5} />
        <circle cx="30" cy="28" r="15" fill={i ? "#dfe5ee" : GREEN} /><text x="30" y="34.5" textAnchor="middle" fontSize="18" fontWeight="700" fill={i ? "#55627a" : "#fff"}>{i + 1}</text>
        <svg x="56" y="6" width="47" height="44" viewBox="0 0 120 112">{PICTURES[name]}</svg>
        <rect x="116" y="24" width={[66, 48, 34][i]} height="9" rx="4.5" fill={i ? LINE : GREEN} />
      </g></g>
    ))}
  </>,
  // a number, and the line of the file it was read from
  source: <>
    <Sheet x={14} y={46} on={2} />
    <path className="go-fade" style={after(450)} d="M78 100h64" stroke={GREEN} strokeWidth="5" strokeLinecap="round" strokeDasharray="1 11" />
    <g className="go-pop" style={after(650)}><rect x="146" y="64" width="82" height="72" rx="14" fill="#fff" stroke={GREEN} strokeWidth="5" /><text x="187" y="114" textAnchor="middle" fontSize="40" fontWeight="700" fill={INK}>19</text></g>
    <g className="go-pop" style={after(1000)}><Tick x={226} y={64} /></g>
  </>,
  // the files and the AI on one laptop, locked
  local: <>
    <rect x="34" y="18" width="172" height="128" rx="12" fill={INK} /><rect x="43" y="27" width="154" height="110" rx="5" fill="#fff" />
    <path d="M12 150h216l-10 20q-3 5-9 5H31q-6 0-9-5z" fill={SLATE} />
    <g transform="translate(58 38) scale(0.8)"><Sheet x={0} y={0} /></g>
    <g transform="translate(158 82)"><path className="go-drop" style={after(750)} d="M-15-4v-12a15 15 0 0 1 30 0v12" fill="none" stroke={GREEN} strokeWidth="7" /><rect x="-24" y="-6" width="48" height="38" rx="8" fill={GREEN} /><circle cy="10" r="5" fill="#fff" /><path d="M0 10v10" stroke="#fff" strokeWidth="4" strokeLinecap="round" /></g>
  </>,
};

/** One drawing for each question to the room, and for each cost, twice as wide as high. */
const ASKED = {
  // forty hubs, and the four of the demo
  hubs: <>{Array.from({ length: 40 }, (_, i) => {
    const hub = (color: string) => <><rect x="2" y="7" width="24" height="23" fill="#e6ebf2" /><rect width="28" height="8" rx="1.5" fill={color} /><rect x="8" y="16" width="12" height="14" fill={color} fillOpacity="0.75" /></>;
    return <g key={i} transform={`translate(${4 + (i % 10) * 36} ${7 + Math.floor(i / 10) * 45})`}><g className="go-pop" style={after(300 + (i % 10 + Math.floor(i / 10)) * 45)}>{hub(SLATE)}</g>{i < 4 && <g className="go-fade" style={after(1150)}>{hub(GREEN)}</g>}</g>;
  })}</>,
  // a full turn of the clock, and the three files to compare
  minutes: <>
    <circle cx="88" cy="90" r="76" fill="#fff" stroke={INK} strokeWidth="8" />
    <circle cx="88" cy="90" r="33" pathLength={1} className="go-draw" style={{ ...after(350), animationDuration: "1.4s", rotate: "-90deg", transformOrigin: "88px 90px" }} fill="none" stroke={RED} strokeOpacity="0.24" strokeWidth="66" />
    {[0, 90, 180, 270].map((a) => <path key={a} d="M88 24v10" stroke={SLATE} strokeWidth="5" strokeLinecap="round" transform={`rotate(${a} 88 90)`} />)}
    <path className="go-spin origin-[88px_90px]" style={{ ...after(350), animationDuration: "1.4s" }} d="M88 90V38" stroke={INK} strokeWidth="7" strokeLinecap="round" /><circle cx="88" cy="90" r="7" fill={INK} />
    {[1, 3, 2].map((on, i) => <g key={on} className="go-rise" style={after(500 + i * 200)}><g transform={`translate(${192 + i * 57} 58) scale(0.6)`}><Sheet x={0} y={0} on={on} /></g></g>)}
  </>,
  // out of the door, and the empty place someone new has to fill
  leave: <>
    <rect x="206" y="14" width="82" height="152" rx="4" fill="#dfe5ee" /><path d="M206 14l50 18v148l-50-14z" fill={SLATE} /><circle cx="244" cy="104" r="4" fill="#fff" />
    {[0, 1, 2].map((i) => <g key={i} className="go-pop" style={after(300 + i * 200)}><g transform={`translate(${24 + i * 54} 42) scale(1.45)`} {...(i < 2 ? { fill: GREEN } : { fill: "none", stroke: RED, strokeWidth: 2, strokeDasharray: "5 4" })}><circle cx="13" cy="13" r="11" /><path d="M0 74V46a13 13 0 0 1 26 0v28z" /></g></g>)}
    <g className="go-rise" style={after(900)}><g transform="translate(296 42) scale(1.45)" fill={GREEN} opacity="0.4"><circle cx="13" cy="13" r="11" /><path d="M0 74V46a13 13 0 0 1 26 0v28z" /></g></g>
    <path className="go-fade" style={after(800)} d="M176 100h24m-10-10 10 10-10 10" fill="none" stroke={RED} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
  </>,
  // another trip, a call, a penalty
  cost: <>
    {[
      <g key="trip" transform="translate(0 38) scale(0.52)"><Bike /></g>,
      <g key="call" transform="translate(150 36) scale(0.58)"><Phone /><path d="M116 58q15 34 0 68M-14 58q-15 34 0 68" fill="none" stroke={GREEN} strokeWidth="8" strokeLinecap="round" /></g>,
      <g key="fine" transform="translate(252 34)">{PICTURES.fine}</g>,
    ].map((x, i) => <g key={x.key} className="go-pop" style={after(300 + i * 300)}>{x}</g>)}
    {[122, 238].map((x, i) => <path key={x} className="go-fade" style={after(500 + i * 300)} d={`M${x - 9} 90h18m-9-9v18`} stroke={INK} strokeWidth="5" strokeLinecap="round" />)}
  </>,
};
export type AskName = keyof typeof ASKED;
export const Ask = ({ name, className }: { name: AskName; className?: string }) => <svg viewBox="0 0 360 180" aria-hidden className={className}>{ASKED[name]}</svg>;

export const Scene = ({ name, className }: { name: keyof typeof SCENES; className?: string }) => <svg viewBox="0 0 244 200" aria-hidden className={className}>{SCENES[name]}</svg>;
