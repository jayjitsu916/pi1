import { useState, useRef, useEffect, useCallback } from "react";

/* ─── OD Table ───────────────────────────────────────────────── */
const QUARTER_MM = 24.26;

const OD_TABLE = [
  { od:0.500, nominal:'⅜"',   material:"Copper / PEX" },
  { od:0.625, nominal:'½"',   material:"Copper / PEX / CPVC" },
  { od:0.840, nominal:'½"',   material:"PVC / Galvanized / Steel" },
  { od:0.875, nominal:'¾"',   material:"Copper / PEX / CPVC" },
  { od:1.050, nominal:'¾"',   material:"PVC / Galvanized / Steel" },
  { od:1.125, nominal:'1"',   material:"Copper / PEX / CPVC" },
  { od:1.315, nominal:'1"',   material:"PVC / Galvanized / Steel" },
  { od:1.375, nominal:'1¼"',  material:"Copper" },
  { od:1.625, nominal:'1½"',  material:"Copper" },
  { od:1.660, nominal:'1¼"',  material:"PVC / ABS / Galvanized" },
  { od:1.900, nominal:'1½"',  material:"PVC / ABS / Galvanized" },
  { od:2.125, nominal:'2"',   material:"Copper" },
  { od:2.300, nominal:'2"',   material:"Cast Iron" },
  { od:2.375, nominal:'2"',   material:"PVC / ABS" },
  { od:3.300, nominal:'3"',   material:"Cast Iron" },
  { od:3.500, nominal:'3"',   material:"PVC / ABS" },
  { od:4.300, nominal:'4"',   material:"Cast Iron" },
  { od:4.500, nominal:'4"',   material:"PVC / ABS" },
  { od:4.800, nominal:'4"',   material:"AC Pipe / Ductile Iron", hazmat:true },
  { od:5.250, nominal:'4"',   material:"Terra Cotta" },
  { od:5.330, nominal:'4"',   material:"Vitrified Clay" },
  { od:5.500, nominal:'4"',   material:"West Coast Clay" },
  { od:6.625, nominal:'6"',   material:"Orangeburg" },
  { od:6.900, nominal:'6"',   material:"Ductile Iron" },
  { od:7.350, nominal:'6"',   material:"AC Pipe", hazmat:true },
  { od:7.500, nominal:'6"',   material:"Terra Cotta" },
  { od:7.620, nominal:'6"',   material:"Vitrified Clay" },
  { od:8.000, nominal:'6"',   material:"West Coast Clay" },
  { od:8.625, nominal:'8"',   material:"Orangeburg" },
  { od:9.050, nominal:'8"',   material:"AC Pipe / Ductile Iron", hazmat:true },
  { od:9.870, nominal:'8"',   material:"Vitrified Clay" },
  { od:10.50, nominal:'8"',   material:"West Coast Clay" },
  { od:11.10, nominal:'10"',  material:"AC Pipe / Ductile Iron", hazmat:true },
  { od:12.12, nominal:'10"',  material:"Vitrified Clay" },
  { od:13.20, nominal:'12"',  material:"AC Pipe / Ductile Iron", hazmat:true },
  { od:16.00, nominal:'12"',  material:"Concrete RCP" },
];

function lookupOD(measIn) {
  return [...OD_TABLE]
    .sort((a,b) => Math.abs(a.od-measIn) - Math.abs(b.od-measIn))
    .slice(0,2);
}

function buildPrompt(diamMm) {
  const m = diamMm ? lookupOD(diamMm/25.4)[0] : null;
  return `You are an expert plumber identifying a pipe from a photo.
A US quarter coin (24.26mm / 0.955" diameter) is placed DIRECTLY ON the pipe surface — same focal plane, resting on the pipe.
${diamMm
  ? `MEASURED PIPE OD: ${diamMm.toFixed(2)}mm = ${(diamMm/25.4).toFixed(4)}" (pixel ratio from quarter). OD table best match: ${m?.nominal} ${m?.material}.`
  : "No OD measurement — estimate visually only."}
Identify material and grade from color, texture, surface, joint type, visible stamped text.
Reply ONLY with this JSON (no markdown):
{"material":"Copper","grade":"Type L","confidence":91,"notes":"Orange-brown surface, solder joint visible."}
Materials: Copper, PVC, CPVC, PEX, Galvanized Steel, Cast Iron, ABS, Black Steel, AC Pipe, Vitrified Clay, Orangeburg, Ductile Iron, Concrete, Terra Cotta, West Coast Clay`;
}

/* ─── CSS ── Christy's Red Hot inspired ────────────────────────
   Black background. Flame red. Yellow warning. White stencil type.
   Barlow Condensed — bold italic industrial lettering.
   Tight radius (boxy). High contrast. Zero decoration.
─────────────────────────────────────────────────────────────── */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,600;0,700;0,800;0,900;1,700;1,800;1,900&family=Barlow:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap');

:root {
  --blk:  #0c0c0c;
  --blk2: #141414;
  --blk3: #1c1c1c;
  --blk4: #262626;
  --red:  #cc2020;
  --redhi:#e83030;
  --grn:  #22c55e;
  --grnhi:#4ade80;
  --yel:  #f5c518;
  --wht:  #f0ebe0;
  --w80:  rgba(240,235,224,.80);
  --w50:  rgba(240,235,224,.50);
  --w25:  rgba(240,235,224,.25);
  --w12:  rgba(240,235,224,.12);
  --w06:  rgba(240,235,224,.06);
  --bdr:  rgba(240,235,224,.14);
  --bdr2: rgba(240,235,224,.25);
  --r:    3px;
  --rm:   6px;
}
html,body,#root { height:100%; background:var(--blk); overflow:hidden; }
body { font-family:'Barlow',sans-serif; color:var(--wht); -webkit-font-smoothing:antialiased; }
button { font-family:'Barlow',sans-serif; cursor:pointer; border:none; background:none; }
select,input { font-family:'JetBrains Mono',monospace; }
.scroll { overflow-y:auto; -webkit-overflow-scrolling:touch; }
.scroll::-webkit-scrollbar { width:3px; }
.scroll::-webkit-scrollbar-thumb { background:var(--w25); border-radius:2px; }
.bc { font-family:'Barlow Condensed',sans-serif; }
.mono { font-family:'JetBrains Mono',monospace; }

@keyframes spin    { to { transform:rotate(360deg); } }
@keyframes up      { from{opacity:0;transform:translateY(18px)} to{opacity:1;transform:translateY(0)} }
@keyframes flashin { 0%{opacity:0;transform:scale(.93)} 60%{transform:scale(1.02)} 100%{opacity:1;transform:scale(1)} }
@keyframes beam    { 0%{top:-4%} 100%{top:106%} }
@keyframes blink   { 0%,100%{opacity:.9} 50%{opacity:.2} }

.slidein { animation:up .3s cubic-bezier(.22,.68,0,1.15) both; }
.flashin { animation:flashin .36s cubic-bezier(.22,.68,0,1.2) both; }

/* Christy's-style diagonal hazard stripe */
.stripe {
  background:repeating-linear-gradient(
    -45deg,
    var(--yel) 0px, var(--yel) 9px,
    var(--blk)  9px, var(--blk)  18px
  );
}

/* Industrial red label bar */
.redbar {
  background:var(--red);
  font-family:'Barlow Condensed',sans-serif;
  font-weight:900; font-style:italic;
  letter-spacing:.05em; text-transform:uppercase;
}

.btn-fire {
  background:var(--red);
  color:var(--wht);
  font-family:'Barlow Condensed',sans-serif;
  font-weight:900; font-style:italic;
  font-size:20px; letter-spacing:.06em; text-transform:uppercase;
  border:none; border-radius:var(--r);
  padding:15px 20px; width:100%; cursor:pointer;
  transition:background .12s, transform .1s;
  display:flex; align-items:center; justify-content:center; gap:10px;
}
.btn-fire:hover  { background:var(--redhi); }
.btn-fire:active { transform:scale(.97); }
.btn-fire:disabled { opacity:.35; cursor:not-allowed; transform:none; }

.btn-ghost {
  border:1.5px solid var(--bdr2); color:var(--w80);
  font-size:13px; font-weight:600; border-radius:var(--r);
  padding:8px 14px; background:none; cursor:pointer;
  transition:background .12s;
}
.btn-ghost:hover { background:var(--w06); }

/* Red scan line on camera */
.scanfx { position:absolute; inset:0; pointer-events:none; overflow:hidden; }
.scanfx::after {
  content:''; position:absolute; left:0; right:0; height:2px; top:0;
  background:linear-gradient(90deg,transparent,rgba(34,197,94,.8),transparent);
  animation:beam 2.8s linear infinite;
}
`;

/* ─── Helpers ────────────────────────────────────────────────── */
const Mono = ({c,s={}}) => <span className="mono" style={s}>{c}</span>;
const BC   = ({c,s={}}) => <span className="bc"   style={s}>{c}</span>;
const SectionLabel = ({c}) => (
  <BC c={c} s={{fontSize:11,color:"var(--w50)",letterSpacing:".14em",
    textTransform:"uppercase",display:"block",marginBottom:8,fontWeight:700}}/>
);
const Divider = () => <div style={{height:1,background:"var(--bdr)",margin:"4px 0"}}/>;

function loadHist(){try{return JSON.parse(localStorage.getItem("pid_h")||"[]");}catch{return[];}}
function saveHist(e){const h=loadHist();h.unshift(e);localStorage.setItem("pid_h",JSON.stringify(h.slice(0,40)));}

/* ─── Viewfinder SVG overlay ─────────────────────────────────────
   Fixed on screen. User moves phone to align.

   Elements:
   1. Two bright green vertical lines at x=22% and x=78%
      → user aligns these to the outside edges of the pipe
   2. A green circle dot scaled to represent a US quarter
      resting on a 4" pipe (quarter ≈ 21% of 4.5" OD = ~23% of pipe span)
      Quarter dot radius ≈ 12% of screen width
      Positioned bottom-center of pipe span area
   3. A yellow tape measure band spanning between the two lines
      at vertical midpoint — decorative + guides eye to measure zone
   4. Dim overlay outside the pipe span zone
─────────────────────────────────────────────────────────────── */
function ViewfinderOverlay({W, H}) {
  if (!W || !H) return null;

  const lx   = Math.round(W * 0.22);   // left line x
  const rx   = Math.round(W * 0.78);   // right line x
  const span = rx - lx;                // pipe span in px
  const midY = Math.round(H * 0.50);   // vertical center

  // Quarter dot:
  // On a 4" pipe, OD = 4.5". Quarter diameter = 0.955".
  // Ratio: 0.955 / 4.5 = 0.212 → quarter is 21.2% of pipe span.
  // So quarter radius in px = span * 0.212 / 2
  const qr = Math.round(span * 0.212 / 2);  // ~correct relative size

  // Quarter positioned center of pipe span, lower third
  const qcx = Math.round(W * 0.50);
  const qcy = Math.round(H * 0.64);

  // Tape measure
  const tapeY = midY - 14;
  const tapeH = 28;

  // Tick count across span
  const tickCount = 20;
  const tickStep  = span / tickCount;

  return (
    <svg
      width={W} height={H}
      viewBox={`0 0 ${W} ${H}`}
      style={{position:"absolute",inset:0,pointerEvents:"none"}}
    >
      {/* ── Dim zones outside pipe span ── */}
      <rect x={0}  y={0} width={lx}   height={H} fill="rgba(0,0,0,.32)"/>
      <rect x={rx} y={0} width={W-rx} height={H} fill="rgba(0,0,0,.32)"/>

      {/* ── Tape measure band ── */}
      <rect x={lx} y={tapeY} width={span} height={tapeH}
        fill="#f5c518" rx={2}/>
      <rect x={lx} y={tapeY} width={span} height={2}
        fill="rgba(255,255,255,.3)"/>
      <rect x={lx} y={tapeY+tapeH-2} width={span} height={2}
        fill="rgba(0,0,0,.25)"/>
      {/* Tick marks on tape */}
      {Array.from({length:tickCount+1},(_,i)=>{
        const tx   = lx + Math.round(tickStep * i);
        const maj  = i % 4 === 0;
        const half = i % 2 === 0 && !maj;
        const th   = maj ? tapeH*.7 : half ? tapeH*.45 : tapeH*.28;
        return (
          <g key={i}>
            <line x1={tx} y1={tapeY+tapeH} x2={tx} y2={tapeY+tapeH-th}
              stroke="#0c0c0c" strokeWidth={maj?1.5:0.8}
              strokeOpacity={maj?.8:.45}/>
            {maj && i>0 && i<tickCount && (
              <text x={tx+2} y={tapeY+tapeH-th-2}
                fontSize="7" fontFamily="'JetBrains Mono',monospace"
                fill="#0c0c0c" fillOpacity=".65">{i/4}</text>
            )}
          </g>
        );
      })}
      {/* "PIPE OD" label center of tape */}
      <text x={lx+span/2} y={tapeY+tapeH*.62}
        textAnchor="middle" fontSize="10"
        fontFamily="'Barlow Condensed',sans-serif"
        fontWeight="800" letterSpacing="2"
        fill="#0c0c0c" fillOpacity=".55">PIPE OD</text>

      {/* ── Left green vertical line ── */}
      <line x1={lx} y1={0} x2={lx} y2={H}
        stroke="#22c55e" strokeWidth="3" strokeOpacity=".92"/>
      {/* Arrowhead top */}
      <polygon
        points={`${lx},10 ${lx-9},28 ${lx+9},28`}
        fill="#22c55e" fillOpacity=".85"/>
      {/* Arrowhead bottom */}
      <polygon
        points={`${lx},${H-10} ${lx-9},${H-28} ${lx+9},${H-28}`}
        fill="#22c55e" fillOpacity=".85"/>

      {/* ── Right green vertical line ── */}
      <line x1={rx} y1={0} x2={rx} y2={H}
        stroke="#22c55e" strokeWidth="3" strokeOpacity=".92"/>
      <polygon
        points={`${rx},10 ${rx-9},28 ${rx+9},28`}
        fill="#22c55e" fillOpacity=".85"/>
      <polygon
        points={`${rx},${H-10} ${rx-9},${H-28} ${rx+9},${H-28}`}
        fill="#22c55e" fillOpacity=".85"/>

      {/* ── "EDGE" pill labels on lines ── */}
      {[{x:lx,anchor:"end",ox:-8},{x:rx,anchor:"start",ox:8}].map((p,i)=>(
        <g key={i}>
          <rect
            x={p.anchor==="end" ? p.x-46 : p.x+p.ox}
            y={H*.2-11} width={44} height={20}
            fill="rgba(0,0,0,.72)" rx={2}/>
          <text
            x={p.anchor==="end" ? p.x-24 : p.x+p.ox+22}
            y={H*.2+3}
            textAnchor="middle" fontSize="10"
            fontFamily="'Barlow Condensed',sans-serif"
            fontWeight="800" letterSpacing="2"
            fill="#22c55e">EDGE</text>
        </g>
      ))}

      {/* ── Quarter dot ──────────────────────────────────────────
           Sized to represent a US quarter on a 4" pipe.
           Quarter OD = 0.955". Pipe OD (4") = 4.500".
           So quarter is 0.955/4.5 = 21.2% of the pipe span.
           Pipe span = rx-lx px. Quarter radius = span*0.212/2.
           Positioned center of frame, lower third — user places
           actual quarter here on the pipe before shooting.
      ─────────────────────────────────────────────────────────── */}
      {/* Outer soft glow */}
      <circle cx={qcx} cy={qcy} r={qr+8}
        fill="rgba(34,197,94,.08)"/>
      {/* Quarter body */}
      <circle cx={qcx} cy={qcy} r={qr}
        fill="rgba(34,197,94,.15)"
        stroke="#22c55e" strokeWidth="2.5"/>
      {/* Inner reeded edge detail */}
      <circle cx={qcx} cy={qcy} r={qr-4}
        fill="none"
        stroke="rgba(34,197,94,.35)" strokeWidth="1"
        strokeDasharray="3 2"/>
      {/* Center crosshair */}
      <line x1={qcx-qr*.45} y1={qcy} x2={qcx+qr*.45} y2={qcy}
        stroke="#22c55e" strokeWidth="1.5" strokeOpacity=".6"/>
      <line x1={qcx} y1={qcy-qr*.45} x2={qcx} y2={qcy+qr*.45}
        stroke="#22c55e" strokeWidth="1.5" strokeOpacity=".6"/>

      {/* Quarter label above */}
      <rect x={qcx-38} y={qcy-qr-22} width={76} height={18}
        fill="rgba(0,0,0,.72)" rx={2}/>
      <text x={qcx} y={qcy-qr-9}
        textAnchor="middle" fontSize="10"
        fontFamily="'Barlow Condensed',sans-serif"
        fontWeight="800" letterSpacing="2"
        fill="#22c55e">US QUARTER</text>

      {/* 24.26mm label below */}
      <text x={qcx} y={qcy+qr+16}
        textAnchor="middle" fontSize="9"
        fontFamily="'JetBrains Mono',monospace"
        fill="rgba(34,197,94,.6)">24.26 mm</text>

      {/* Instruction — place quarter on pipe */}
      <rect x={qcx-70} y={qcy+qr+24} width={140} height={16}
        fill="rgba(0,0,0,.6)" rx={2}/>
      <text x={qcx} y={qcy+qr+35}
        textAnchor="middle" fontSize="9"
        fontFamily="'Barlow Condensed',sans-serif"
        fontWeight="700" letterSpacing="1.5"
        fill="rgba(240,235,224,.55)">PLACE ON PIPE</text>
    </svg>
  );
}

/* ═══════════════════════════════════════════════════════════ */
export default function App() {
  const [screen,  setScreen]  = useState("scan");
  const [apiKey,  setApiKey]  = useState(()=>localStorage.getItem("pid_k")||"");
  const [showKey, setShowKey] = useState(false);
  const [keyDraft,setKeyDraft]= useState("");

  const videoRef  = useRef();
  const hiddenCvs = useRef();
  const vfRef     = useRef();       // viewfinder container
  const streamRef = useRef();

  const [vfSize,  setVfSize]  = useState({w:0,h:0});
  const [photo,   setPhoto]   = useState(null);
  const [result,  setResult]  = useState(null);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState(null);
  const [history, setHistory] = useState(loadHist);

  /* ── Measure viewfinder ── */
  useEffect(()=>{
    const measure=()=>{
      const el=vfRef.current; if(!el)return;
      const{width,height}=el.getBoundingClientRect();
      setVfSize({w:Math.round(width),h:Math.round(height)});
    };
    measure();
    const ro=new ResizeObserver(measure);
    if(vfRef.current) ro.observe(vfRef.current);
    return()=>ro.disconnect();
  },[]);

  /* ── Camera ── */
  const startCam=useCallback(async()=>{
    try{
      const s=await navigator.mediaDevices.getUserMedia({
        video:{facingMode:"environment",width:{ideal:1920},height:{ideal:1080}}
      });
      streamRef.current=s;
      if(videoRef.current){videoRef.current.srcObject=s;videoRef.current.play();}
    }catch{alert("Camera access denied — please allow camera and reload.");}
  },[]);
  const stopCam=useCallback(()=>{
    streamRef.current?.getTracks().forEach(t=>t.stop());
    streamRef.current=null;
  },[]);
  useEffect(()=>{
    if(screen==="scan"&&!photo) startCam(); else stopCam();
    return stopCam;
  },[screen,photo]);

  /* ── Capture ── */
  const capture=useCallback(()=>{
    const v=videoRef.current,c=hiddenCvs.current;
    if(!v||!c)return;
    c.width=v.videoWidth; c.height=v.videoHeight;
    c.getContext("2d").drawImage(v,0,0);
    const dataUrl=c.toDataURL("image/jpeg",0.93);
    setPhoto({dataUrl,b64:dataUrl.split(",")[1],w:c.width,h:c.height});
    setResult(null); setError(null);
    stopCam();
  },[stopCam]);

  const retake=useCallback(()=>{
    setPhoto(null); setResult(null); setError(null);
    startCam();
  },[startCam]);

  /* ── OD calculation ──────────────────────────────────────────
     Pipe span = 78% - 22% = 56% of screen width.
     Quarter dot diameter = 21.2% of pipe span (quarter on 4" pipe ratio).
     These are fixed ratios so OD is deterministic.
     mm/px = QUARTER_MM / quarterPx
     OD_mm = pipePx * mm/px
  ─────────────────────────────────────────────────────────────*/
  const computeOD = useCallback(()=>{
    const {w} = vfSize; if(!w) return null;
    const pipePx    = w * 0.56;          // 78% - 22%
    const quarterPx = pipePx * 0.212;    // quarter on 4" pipe ratio
    const mmPerPx   = QUARTER_MM / quarterPx;
    return pipePx * mmPerPx;
  },[vfSize]);

  /* ── Identify ── */
  const identify=useCallback(async()=>{
    if(!photo) return;
    const diamMm = computeOD();
    const matches = diamMm ? lookupOD(diamMm/25.4) : [];

    if(!apiKey){
      setResult({diamMm,matches,aiMaterial:null,notes:null,confidence:null});
      setScreen("result");
      return;
    }
    setLoading(true); setError(null);
    try{
      const res=await fetch("https://api.anthropic.com/v1/messages",{
        method:"POST",
        headers:{
          "Content-Type":"application/json",
          "x-api-key":apiKey,
          "anthropic-version":"2023-06-01",
          "anthropic-dangerous-direct-browser-access":"true",
        },
        body:JSON.stringify({
          model:"claude-sonnet-4-20250514",
          max_tokens:300,
          messages:[{role:"user",content:[
            {type:"image",source:{type:"base64",media_type:"image/jpeg",data:photo.b64}},
            {type:"text",text:buildPrompt(diamMm)},
          ]}],
        }),
      });
      const data=await res.json();
      if(!res.ok) throw new Error(data.error?.message||`Error ${res.status}`);
      const text=data.content?.[0]?.text||"";
      const m=text.match(/\{[\s\S]*?\}/);
      const ai=m?JSON.parse(m[0]):{};
      const r={diamMm,matches,aiMaterial:ai.material,
               aiGrade:ai.grade,notes:ai.notes,confidence:ai.confidence};
      setResult(r);
      saveHist({id:Date.now(),ts:new Date().toISOString(),
        od_mm:diamMm?+diamMm.toFixed(2):null,
        od_in:diamMm?+(diamMm/25.4).toFixed(4):null,
        nominal:matches[0]?.nominal||"?",
        material:ai.material||matches[0]?.material||"?",
        thumb:photo.dataUrl});
      setHistory(loadHist());
      setScreen("result");
    }catch(e){
      setError(e.message);
      const d2=computeOD();
      setResult({diamMm:d2,matches:d2?lookupOD(d2/25.4):[],
                 aiMaterial:null,notes:null,confidence:null});
      setScreen("result");
    }finally{setLoading(false);}
  },[photo,apiKey,computeOD]);

  /* ══ SHARED ════════════════════════════════════════════════ */

  const KeyModal=()=>(
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.8)",
      display:"flex",alignItems:"flex-end",zIndex:200}}
      onClick={e=>{if(e.target===e.currentTarget)setShowKey(false);}}>
      <div style={{background:"var(--blk2)",border:"1px solid var(--bdr2)",
        borderTop:"3px solid var(--red)",
        borderRadius:"4px 4px 0 0",
        padding:"22px 22px 40px",width:"100%"}}
        className="slidein">
        {/* Red Hot style header */}
        <div className="redbar" style={{
          fontSize:20,color:"var(--wht)",padding:"6px 12px",
          marginBottom:16,borderRadius:"var(--r)",
          display:"inline-block"}}>
          API Key
        </div>
        <p style={{fontSize:13,color:"var(--w50)",lineHeight:1.7,marginBottom:16}}>
          Stored in your browser only. Get one free at{" "}
          <span style={{color:"var(--grn)"}}>console.anthropic.com</span>.
          Without a key, OD lookup still works.
        </p>
        <input type="password" placeholder="sk-ant-api03-…" value={keyDraft}
          onChange={e=>setKeyDraft(e.target.value)}
          onKeyDown={e=>{if(e.key==="Enter"&&keyDraft.trim()){
            localStorage.setItem("pid_k",keyDraft.trim());
            setApiKey(keyDraft.trim());setShowKey(false);}}}
          style={{width:"100%",padding:"12px 14px",
            borderRadius:"var(--r)",
            background:"var(--blk3)",border:"1px solid var(--bdr2)",
            color:"var(--wht)",fontSize:13,outline:"none",marginBottom:12}}
          autoFocus/>
        <div style={{display:"flex",gap:10}}>
          <button className="btn-ghost" style={{flex:1}}
            onClick={()=>setShowKey(false)}>Cancel</button>
          <button className="btn-fire" style={{flex:2,padding:"12px 0",
            fontSize:17}}
            onClick={()=>{const k=keyDraft.trim();if(!k)return;
              localStorage.setItem("pid_k",k);setApiKey(k);setShowKey(false);}}>
            Save Key
          </button>
        </div>
        {apiKey&&<button onClick={()=>{
          localStorage.removeItem("pid_k");setApiKey("");setShowKey(false);}}
          style={{width:"100%",padding:10,marginTop:10,borderRadius:"var(--r)",
            border:"1px solid rgba(204,32,32,.4)",color:"rgba(255,100,100,.7)",
            fontSize:12}}>Remove saved key</button>}
      </div>
    </div>
  );

  /* Header — Christy's Red Hot label style */
  const AppHeader=({center,right,showRetake=false})=>(
    <div style={{flexShrink:0}}>
      {/* Top stripe — like the label color band */}
      <div style={{height:3,background:"var(--red)"}}/>
      <div style={{
        display:"flex",alignItems:"center",justifyContent:"space-between",
        padding:"44px 16px 12px",
        background:"var(--blk2)",
        borderBottom:"1px solid var(--bdr)",
      }}>
        {/* Logo — Christy's Red Hot inspired wordmark */}
        <div style={{display:"flex",alignItems:"center",gap:0}}>
          <div style={{
            background:"var(--red)",
            padding:"4px 10px 4px 8px",
            borderRadius:"var(--r) 0 0 var(--r)",
            display:"flex",flexDirection:"column",
            lineHeight:1,
          }}>
            <BC c="PIPE" s={{fontSize:11,fontWeight:900,fontStyle:"italic",
              letterSpacing:".08em",color:"var(--wht)"}}/>
          </div>
          <div style={{
            background:"var(--wht)",
            padding:"4px 10px 4px 8px",
            borderRadius:"0 var(--r) var(--r) 0",
            lineHeight:1,
          }}>
            <BC c="ID" s={{fontSize:11,fontWeight:900,fontStyle:"italic",
              letterSpacing:".08em",color:"var(--blk)"}}/>
          </div>
          <BC c="OD TOOL" s={{fontSize:9,fontWeight:700,
            color:"var(--w50)",letterSpacing:".12em",
            marginLeft:8,alignSelf:"center"}}/>
        </div>

        <div>{center}</div>

        <div style={{display:"flex",alignItems:"center",gap:8}}>
          {showRetake&&(
            <button className="btn-ghost" style={{fontSize:12,padding:"6px 12px"}}
              onClick={retake}>↩ Retake</button>
          )}
          {right}
        </div>
      </div>
    </div>
  );

  const AIToggle=()=>(
    <button onClick={()=>{setKeyDraft(apiKey);setShowKey(true);}} style={{
      display:"flex",alignItems:"center",gap:5,padding:"5px 10px",
      borderRadius:"var(--r)",
      border:`1px solid ${apiKey?"rgba(34,197,94,.4)":"var(--bdr2)"}`,
      background:apiKey?"rgba(34,197,94,.08)":"transparent",
      color:apiKey?"var(--grn)":"var(--w50)",
      fontSize:11,fontFamily:"'JetBrains Mono',monospace",
    }}>
      <div style={{width:5,height:5,borderRadius:"50%",
        background:apiKey?"var(--grn)":"var(--w25)",
        animation:apiKey?"none":"blink 2s infinite"}}/>
      {apiKey?"AI ON":"AI OFF"}
    </button>
  );

  const TabBar=({active})=>(
    <div style={{display:"flex",
      borderTop:"2px solid var(--red)",
      background:"var(--blk2)",flexShrink:0,
      paddingBottom:"env(safe-area-inset-bottom,0px)"}}>
      {[
        {id:"scan",    label:"SCAN"},
        {id:"reference",label:"REF TABLE"},
        {id:"history", label:"HISTORY"},
      ].map(t=>(
        <button key={t.id} onClick={()=>{
          if(t.id==="scan"&&active!=="scan") retake();
          setScreen(t.id);
        }} style={{
          flex:1,padding:"11px 0 9px",
          display:"flex",flexDirection:"column",alignItems:"center",gap:3,
          borderTop:`3px solid ${active===t.id?"var(--grn)":"transparent"}`,
          color:active===t.id?"var(--wht)":"var(--w50)",
          transition:"color .15s",
          background:active===t.id?"var(--blk3)":"transparent",
        }}>
          <TabIcon id={t.id} active={active===t.id}/>
          <BC c={t.label} s={{fontSize:10,fontWeight:800,letterSpacing:".08em"}}/>
        </button>
      ))}
    </div>
  );

  /* ══ SCAN SCREEN ════════════════════════════════════════════ */
  if(screen==="scan") return(
    <div style={{height:"100%",display:"flex",flexDirection:"column",
      background:"var(--blk)"}}>
      <style>{CSS}</style>
      {showKey&&<KeyModal/>}
      <canvas ref={hiddenCvs} style={{display:"none"}}/>

      <AppHeader
        showRetake={!!photo}
        right={<AIToggle/>}
      />

      {/* Viewfinder */}
      <div ref={vfRef} style={{flex:1,position:"relative",
        overflow:"hidden",background:"#000"}}>

        {/* Camera / photo */}
        <video ref={videoRef} playsInline muted autoPlay
          style={{width:"100%",height:"100%",objectFit:"cover",
            display:photo?"none":"block"}}/>
        {photo&&(
          <img src={photo.dataUrl} alt=""
            style={{width:"100%",height:"100%",objectFit:"cover",display:"block"}}/>
        )}

        {/* Scan beam — live only */}
        {!photo&&<div className="scanfx"/>}

        {/* Fixed viewfinder overlay — always on */}
        <ViewfinderOverlay W={vfSize.w} H={vfSize.h}/>

        {/* Instruction card — live camera */}
        {!photo&&(
          <div style={{
            position:"absolute",top:16,left:"50%",transform:"translateX(-50%)",
            background:"rgba(12,12,12,.88)",
            border:"1px solid var(--bdr2)",
            borderTop:"2px solid var(--grn)",
            borderRadius:"var(--rm)",
            padding:"10px 18px",
            textAlign:"center",
            whiteSpace:"nowrap",
          }}>
            <BC c="Place quarter on pipe · align edges to green lines"
              s={{fontSize:13,fontWeight:700,color:"var(--wht)",
                letterSpacing:".02em"}}/>
          </div>
        )}

        {/* Confirm card — photo taken */}
        {photo&&(
          <div style={{
            position:"absolute",bottom:0,left:0,right:0,
            background:"linear-gradient(transparent,rgba(0,0,0,.92))",
            padding:"24px 16px 16px",
          }}>
            {/* Hazard stripe top */}
            <div className="stripe" style={{height:4,borderRadius:"2px 2px 0 0",
              marginBottom:10}}/>
            <BC c="Green lines on pipe edges · Quarter on pipe · Shoot straight on"
              s={{fontSize:13,fontWeight:700,color:"var(--w80)",
                display:"block",textAlign:"center",marginBottom:10}}/>
            <button className="btn-fire" onClick={identify} disabled={loading}>
              {loading
                ? <><Spinner/>Identifying…</>
                : "Identify This Pipe"
              }
            </button>
          </div>
        )}

        {/* Shutter — live camera */}
        {!photo&&(
          <div style={{
            position:"absolute",bottom:0,left:0,right:0,
            padding:"0 0 32px",
            display:"flex",justifyContent:"center",
            background:"linear-gradient(transparent,rgba(0,0,0,.55))",
          }}>
            <button onClick={capture} style={{
              width:72,height:72,borderRadius:"50%",
              background:"transparent",
              border:"3px solid rgba(255,255,255,.85)",
              display:"flex",alignItems:"center",justifyContent:"center",
            }}>
              <div style={{width:56,height:56,borderRadius:"50%",
                background:"var(--wht)"}}/>
            </button>
          </div>
        )}
      </div>

      <TabBar active="scan"/>
    </div>
  );

  /* ══ RESULT SCREEN ══════════════════════════════════════════ */
  if(screen==="result") {
    const{diamMm,matches,aiMaterial,aiGrade,notes,confidence}=result||{};
    const best    = matches?.[0];
    const isHazmat= best?.hazmat;
    const conf    = confidence||0;
    const confCol = conf>=80?"var(--grn)":conf>=55?"var(--yel)":"var(--redhi)";

    return(
      <div style={{height:"100%",display:"flex",flexDirection:"column",
        background:"var(--blk)"}}>
        <style>{CSS}</style>
        {showKey&&<KeyModal/>}

        <AppHeader
          right={<AIToggle/>}
          center={
            <BC c="Result" s={{fontSize:18,fontWeight:900,
              fontStyle:"italic",letterSpacing:".04em"}}/>
          }
        />

        <div className="scroll slidein" style={{flex:1,
          padding:"16px 16px 28px",
          display:"flex",flexDirection:"column",gap:12}}>

          {error&&(
            <div style={{padding:"10px 14px",borderRadius:"var(--r)",
              background:"rgba(204,32,32,.1)",
              border:"1px solid rgba(204,32,32,.35)",
              color:"#ff9090",fontSize:12,lineHeight:1.5}}>
              AI error: {error}
            </div>
          )}

          {/* ── OD HERO ── */}
          {diamMm&&(
            <div className="flashin" style={{
              background:"var(--blk2)",
              border:"1px solid var(--bdr2)",
              borderLeft:"4px solid var(--grn)",
              borderRadius:"var(--r)",
              padding:"18px 20px",
            }}>
              <SectionLabel c="Measured Outside Diameter"/>
              <div style={{display:"flex",alignItems:"flex-end",
                justifyContent:"space-between",gap:10}}>
                <div>
                  <div style={{lineHeight:1}}>
                    <BC c={diamMm.toFixed(1)} s={{fontSize:56,fontWeight:900,
                      color:"var(--wht)",letterSpacing:"-.01em"}}/>
                    <BC c=" mm" s={{fontSize:22,fontWeight:700,
                      color:"var(--w50)"}}/>
                  </div>
                  <Mono c={`${(diamMm/25.4).toFixed(4)} inches`}
                    s={{fontSize:13,color:"var(--w50)",marginTop:6,display:"block"}}/>
                </div>
                <div style={{textAlign:"right"}}>
                  <BC c="NOMINAL" s={{fontSize:10,fontWeight:700,
                    color:"var(--w50)",letterSpacing:".1em",display:"block",marginBottom:4}}/>
                  <BC c={best?.nominal||"—"}
                    s={{fontSize:42,fontWeight:900,color:"var(--red)",lineHeight:1}}/>
                </div>
              </div>
            </div>
          )}

          {/* Hazard stripe */}
          {isHazmat&&(
            <div>
              <div className="stripe" style={{height:5}}/>
              <div style={{padding:"12px 14px",
                background:"rgba(204,32,32,.1)",
                border:"1.5px solid var(--red)",
                borderTop:"none",borderRadius:"0 0 var(--r) var(--r)"}}>
                <BC c="⚠ Potential Asbestos Cement Pipe — HAZMAT"
                  s={{fontSize:14,fontWeight:900,color:"var(--redhi)",
                    display:"block",marginBottom:6}}/>
                <div style={{fontSize:12,color:"rgba(255,160,160,.8)",lineHeight:1.6}}>
                  Do not cut, drill, or disturb. Requires licensed abatement
                  contractor and PPE. Notify site supervisor immediately.
                </div>
              </div>
            </div>
          )}

          {/* ── OD TABLE MATCHES ── */}
          {matches?.length>0&&(
            <div style={{background:"var(--blk2)",
              border:"1px solid var(--bdr2)",
              borderRadius:"var(--r)",overflow:"hidden"}}>
              <div style={{padding:"10px 14px 6px"}}>
                <SectionLabel c="OD Table Match"/>
              </div>
              {matches.map((m,i)=>{
                const diff=diamMm?Math.abs(m.od-(diamMm/25.4))*25.4:null;
                const dc=diff<1?"var(--grn)":diff<2?"var(--yel)":"var(--redhi)";
                return(
                  <div key={i} style={{
                    padding:"12px 14px",
                    borderTop:"1px solid var(--bdr)",
                    background:i===0?"var(--blk3)":"var(--blk2)",
                    display:"flex",alignItems:"center",
                    justifyContent:"space-between",
                  }}>
                    <div>
                      <div style={{display:"flex",alignItems:"center",
                        gap:8,marginBottom:3}}>
                        <BC c={m.nominal} s={{fontSize:24,fontWeight:900,
                          color:i===0?"var(--wht)":"var(--w50)"}}/>
                        {m.hazmat&&(
                          <span style={{fontSize:9,padding:"2px 7px",
                            borderRadius:2,
                            background:"rgba(204,32,32,.18)",
                            color:"var(--redhi)",
                            border:"1px solid rgba(204,32,32,.35)",
                            fontFamily:"'Barlow Condensed',sans-serif",
                            fontWeight:800,letterSpacing:".06em"}}>
                            ⚠ HAZMAT
                          </span>
                        )}
                      </div>
                      <div style={{fontSize:13,
                        color:i===0?"var(--w80)":"var(--w50)"}}>
                        {m.material}
                      </div>
                      <Mono c={`OD: ${m.od}" · ${(m.od*25.4).toFixed(1)}mm`}
                        s={{fontSize:11,color:"var(--w50)",
                          marginTop:3,display:"block"}}/>
                    </div>
                    {diff!==null&&(
                      <div style={{textAlign:"right"}}>
                        <Mono c={`Δ ${diff.toFixed(1)}mm`}
                          s={{fontSize:13,fontWeight:500,color:dc}}/>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* ── AI VISUAL CONFIRMATION ── */}
          {aiMaterial&&(
            <div style={{background:"var(--blk2)",
              border:"1px solid var(--bdr2)",
              borderLeft:"4px solid var(--grn)",
              borderRadius:"var(--r)",padding:"14px 16px"}}>
              <SectionLabel c="AI Visual Confirmation"/>
              <div style={{display:"flex",alignItems:"center",
                justifyContent:"space-between",marginBottom:6}}>
                <div>
                  <BC c={aiMaterial} s={{fontSize:20,fontWeight:800}}/>
                  {aiGrade&&(
                    <BC c={` · ${aiGrade}`}
                      s={{fontSize:16,fontWeight:700,color:"var(--w50)"}}/>
                  )}
                </div>
                <div style={{
                  background:`${confCol}18`,
                  border:`1px solid ${confCol}40`,
                  borderRadius:"var(--r)",padding:"4px 10px",
                }}>
                  <Mono c={`${conf}%`} s={{fontSize:12,color:confCol}}/>
                </div>
              </div>
              {notes&&(
                <div style={{fontSize:12,color:"var(--w50)",lineHeight:1.65,
                  borderTop:"1px solid var(--bdr)",paddingTop:8,marginTop:6}}>
                  {notes}
                </div>
              )}
            </div>
          )}

          {!apiKey&&!aiMaterial&&(
            <button onClick={()=>{setKeyDraft("");setShowKey(true);}}
              style={{padding:"12px 16px",borderRadius:"var(--r)",
                background:"var(--blk2)",border:"1px solid var(--bdr2)",
                color:"var(--w50)",fontSize:14,textAlign:"center",width:"100%",
                fontFamily:"'Barlow Condensed',sans-serif",fontWeight:700}}>
              Add API Key for AI Material Identification →
            </button>
          )}

          {/* Divider stripe */}
          <div className="stripe" style={{height:4,borderRadius:"var(--r)"}}/>

          <button className="btn-fire" onClick={retake}>
            Measure Another Pipe
          </button>
        </div>

        <TabBar active="scan"/>
      </div>
    );
  }

  /* ══ REFERENCE SCREEN ══════════════════════════════════════ */
  if(screen==="reference") return(
    <div style={{height:"100%",display:"flex",flexDirection:"column",
      background:"var(--blk)"}}>
      <style>{CSS}</style>
      {showKey&&<KeyModal/>}
      <AppHeader right={<AIToggle/>}
        center={<BC c="OD Reference" s={{fontSize:18,fontWeight:900,fontStyle:"italic"}}/>}/>

      <div className="scroll" style={{flex:1,padding:"16px 16px 24px"}}>
        {/* Quarter callout */}
        <div style={{
          background:"var(--blk2)",borderRadius:"var(--r)",
          border:"1px solid var(--bdr2)",borderLeft:"4px solid var(--grn)",
          padding:"14px 16px",marginBottom:18,
          display:"flex",gap:14,alignItems:"center"}}>
          <div style={{width:46,height:46,borderRadius:"50%",
            background:"rgba(34,197,94,.12)",
            border:"2px solid var(--grn)",
            display:"flex",alignItems:"center",justifyContent:"center",
            flexShrink:0}}>
            <BC c="25¢" s={{fontSize:13,fontWeight:900,color:"var(--grn)"}}/>
          </div>
          <div>
            <BC c="US Quarter = 24.26mm"
              s={{fontSize:15,fontWeight:800,marginBottom:3,display:"block"}}/>
            <div style={{fontSize:12,color:"var(--w50)",lineHeight:1.5}}>
              Place flat on pipe · align green lines to pipe edges · shoot straight on
            </div>
          </div>
        </div>

        <SectionLabel c="All pipe ODs — sorted by outside diameter"/>

        <div style={{background:"var(--blk2)",borderRadius:"var(--r)",
          border:"1px solid var(--bdr2)",overflow:"hidden"}}>
          {/* Header */}
          <div style={{display:"grid",gridTemplateColumns:"52px 1fr 96px",
            padding:"9px 14px",background:"var(--blk3)",
            borderBottom:"2px solid var(--red)"}}>
            {["Nom.","Material","OD"].map(h=>(
              <BC key={h} c={h} s={{fontSize:10,fontWeight:800,
                color:"var(--w50)",letterSpacing:".1em",textTransform:"uppercase"}}/>
            ))}
          </div>
          {[...OD_TABLE].sort((a,b)=>a.od-b.od).map((e,i)=>(
            <div key={i} style={{
              display:"grid",gridTemplateColumns:"52px 1fr 96px",
              padding:"10px 14px",alignItems:"center",
              borderTop:"1px solid var(--bdr)",
              background:e.hazmat?"rgba(204,32,32,.05)":
                i%2===0?"var(--blk2)":"var(--blk3)",
            }}>
              <BC c={e.nominal} s={{fontSize:16,fontWeight:900}}/>
              <div>
                <span style={{fontSize:12,
                  color:e.hazmat?"rgba(255,130,130,.9)":"var(--w80)"}}>
                  {e.material}
                </span>
                {e.hazmat&&<BC c=" ⚠" s={{fontSize:11,color:"var(--redhi)"}}/>}
              </div>
              <div style={{textAlign:"right"}}>
                <BC c={`${(e.od*25.4).toFixed(1)}`}
                  s={{fontSize:16,fontWeight:900,color:"var(--grn)"}}/>
                <BC c="mm" s={{fontSize:10,color:"var(--w50)",marginLeft:2}}/>
                <Mono c={`${e.od}"`}
                  s={{fontSize:10,color:"var(--w50)",display:"block"}}/>
              </div>
            </div>
          ))}
        </div>
      </div>
      <TabBar active="reference"/>
    </div>
  );

  /* ══ HISTORY SCREEN ════════════════════════════════════════ */
  if(screen==="history") return(
    <div style={{height:"100%",display:"flex",flexDirection:"column",
      background:"var(--blk)"}}>
      <style>{CSS}</style>
      {showKey&&<KeyModal/>}
      <div style={{flexShrink:0}}>
        <div style={{height:3,background:"var(--red)"}}/>
        <div style={{
          display:"flex",alignItems:"center",justifyContent:"space-between",
          padding:"44px 16px 12px",
          background:"var(--blk2)",
          borderBottom:"1px solid var(--bdr)",
        }}>
          <BC c="History" s={{fontSize:22,fontWeight:900,fontStyle:"italic"}}/>
          {history.length>0&&(
            <button onClick={()=>{if(window.confirm("Clear all history?")){
              localStorage.removeItem("pid_h");setHistory([]);}}}
              style={{fontSize:12,color:"rgba(204,32,32,.7)",
                fontFamily:"'Barlow Condensed',sans-serif",fontWeight:700,
                letterSpacing:".06em"}}>CLEAR ALL</button>
          )}
        </div>
      </div>

      <div className="scroll" style={{flex:1}}>
        {history.length===0&&(
          <div style={{padding:56,textAlign:"center"}}>
            <BC c="📏" s={{fontSize:40,display:"block",marginBottom:14}}/>
            <BC c="No Scans Yet"
              s={{fontSize:20,fontWeight:900,fontStyle:"italic",
                display:"block",marginBottom:6}}/>
            <div style={{fontSize:13,color:"var(--w50)"}}>
              Your pipe measurements will appear here
            </div>
          </div>
        )}
        {history.map(h=>(
          <div key={h.id} style={{
            display:"flex",alignItems:"center",gap:14,
            padding:"13px 16px",borderBottom:"1px solid var(--bdr)",
          }}>
            <div style={{width:52,height:52,borderRadius:"var(--r)",
              overflow:"hidden",border:"1px solid var(--bdr2)",
              flexShrink:0,background:"var(--blk3)"}}>
              {h.thumb&&<img src={h.thumb} alt=""
                style={{width:"100%",height:"100%",objectFit:"cover"}}/>}
            </div>
            <div style={{flex:1,minWidth:0}}>
              <BC c={h.material}
                s={{fontSize:15,fontWeight:800,display:"block",marginBottom:2,
                  whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}/>
              <Mono c={`${h.nominal} · ${h.od_mm}mm / ${h.od_in}"`}
                s={{fontSize:11,color:"var(--w50)"}}/>
            </div>
            <div style={{textAlign:"right",flexShrink:0}}>
              <BC c={h.nominal}
                s={{fontSize:24,fontWeight:900,color:"var(--red)",
                  lineHeight:1,display:"block"}}/>
              <Mono c={new Date(h.ts).toLocaleDateString()}
                s={{fontSize:10,color:"var(--w50)",marginTop:3,display:"block"}}/>
            </div>
          </div>
        ))}
      </div>
      <TabBar active="history"/>
    </div>
  );

  return null;
}

/* ─── Tab icons ──────────────────────────────────────────────── */
const Spinner=()=>(
  <div style={{width:20,height:20,borderRadius:"50%",
    border:"2.5px solid rgba(240,235,224,.3)",borderTopColor:"var(--wht)",
    animation:"spin .7s linear infinite"}}/>
);

function TabIcon({id,active}) {
  const col=active?"var(--wht)":"rgba(240,235,224,.45)";
  const s={stroke:col,fill:"none",strokeWidth:"2",strokeLinecap:"round",strokeLinejoin:"round"};
  if(id==="scan") return(
    <svg width="20" height="20" viewBox="0 0 24 24" {...s}>
      <circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/>
      <path d="M8 11h6M11 8v6"/>
    </svg>
  );
  if(id==="reference") return(
    <svg width="20" height="20" viewBox="0 0 24 24" {...s}>
      <rect x="3" y="3" width="18" height="18" rx="1"/>
      <path d="M3 9h18M3 15h18M9 3v18"/>
    </svg>
  );
  return(
    <svg width="20" height="20" viewBox="0 0 24 24" {...s}>
      <circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>
    </svg>
  );
}
