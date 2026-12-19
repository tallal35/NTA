 "use client";

import { useMemo, useRef, useState } from "react";

type Row = {
  timestamp: string;
  source: string;
  destination: string;
  protocol: string;
  bytes: number;
  sourcePort: string;
  destinationPort: string;
  info: string;
};

const sample: Row[] = [
  {timestamp:"2026-12-19 09:00:01",source:"192.168.1.10",destination:"8.8.8.8",protocol:"DNS",bytes:92,sourcePort:"53122",destinationPort:"53",info:"DNS query"},
  {timestamp:"2026-12-19 09:00:02",source:"192.168.1.10",destination:"142.250.190.14",protocol:"HTTPS",bytes:1480,sourcePort:"53123",destinationPort:"443",info:"TLS application data"},
  {timestamp:"2026-12-19 09:00:03",source:"192.168.1.12",destination:"192.168.1.1",protocol:"DHCP",bytes:310,sourcePort:"68",destinationPort:"67",info:"DHCP request"},
  {timestamp:"2026-12-19 09:00:04",source:"192.168.1.15",destination:"1.1.1.1",protocol:"DNS",bytes:105,sourcePort:"53125",destinationPort:"53",info:"DNS query"},
  {timestamp:"2026-12-19 09:00:05",source:"192.168.1.10",destination:"151.101.1.69",protocol:"HTTPS",bytes:2210,sourcePort:"53126",destinationPort:"443",info:"TLS application data"},
  {timestamp:"2026-12-19 09:00:06",source:"192.168.1.20",destination:"192.168.1.10",protocol:"TCP",bytes:64,sourcePort:"445",destinationPort:"50221",info:"TCP connection attempt"},
  {timestamp:"2026-12-19 09:00:07",source:"192.168.1.20",destination:"192.168.1.10",protocol:"TCP",bytes:64,sourcePort:"445",destinationPort:"50221",info:"TCP connection attempt"},
  {timestamp:"2026-12-19 09:00:08",source:"192.168.1.20",destination:"192.168.1.10",protocol:"TCP",bytes:64,sourcePort:"445",destinationPort:"50221",info:"TCP connection attempt"},
  {timestamp:"2026-12-19 09:00:09",source:"192.168.1.10",destination:"9.9.9.9",protocol:"DNS",bytes:98,sourcePort:"53128",destinationPort:"53",info:"DNS query"},
  {timestamp:"2026-12-19 09:00:10",source:"192.168.1.15",destination:"104.16.132.229",protocol:"HTTPS",bytes:1800,sourcePort:"53129",destinationPort:"443",info:"TLS application data"},
  {timestamp:"2026-12-19 09:00:11",source:"192.168.1.12",destination:"192.168.1.1",protocol:"UDP",bytes:220,sourcePort:"5353",destinationPort:"5353",info:"Multicast discovery"},
  {timestamp:"2026-12-19 09:00:12",source:"192.168.1.10",destination:"192.168.1.20",protocol:"HTTP",bytes:640,sourcePort:"80",destinationPort:"53130",info:"HTTP request"}
];

function parseCsv(text: string): Record<string,string>[] {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter(x => x.trim());
  if (lines.length < 2) return [];
  const split = (line: string) => {
    const out: string[] = []; let cur = ""; let quoted = false;
    for (let i=0;i<line.length;i++) {
      const c=line[i];
      if (c === '"') { if (quoted && line[i+1] === '"') {cur+='"';i++;} else quoted=!quoted; }
      else if (c === "," && !quoted) {out.push(cur.trim());cur="";}
      else cur+=c;
    }
    out.push(cur.trim()); return out;
  };
  const headers = split(lines[0]).map(h => h.toLowerCase().replace(/[\s-]+/g,"_"));
  return lines.slice(1).map(line => {
    const vals=split(line); const obj: Record<string,string>={};
    headers.forEach((h,i)=>obj[h]=(vals[i] ?? "").replace(/^"|"$/g,""));
    return obj;
  });
}
function first(o: Record<string, any>, keys: string[], fallback="") {
  for (const k of keys) if (o[k] !== undefined && o[k] !== null && String(o[k]).trim() !== "") return o[k];
  return fallback;
}
function normalize(input: any[]): Row[] {
  return input.map((o:any, i:number) => {
    const x = Object.fromEntries(Object.entries(o ?? {}).map(([k,v])=>[k.toLowerCase().replace(/[\s-]+/g,"_"),v]));
    const n = Number(first(x,["bytes","length","packet_length","frame_len","size"],"0"));
    return {
      timestamp:String(first(x,["timestamp","time","datetime","date"],`Record ${i+1}`)),
      source:String(first(x,["source","src","src_ip","source_ip","ip_source"],"Unknown")),
      destination:String(first(x,["destination","dst","dst_ip","destination_ip","ip_destination"],"Unknown")),
      protocol:String(first(x,["protocol","proto"],"Other")).toUpperCase(),
      bytes:Number.isFinite(n) && n >= 0 ? n : 0,
      sourcePort:String(first(x,["source_port","src_port","sport"],"—")),
      destinationPort:String(first(x,["destination_port","dst_port","dport"],"—")),
      info:String(first(x,["info","summary","description"],""))
    };
  }).filter(r=>r.source!=="Unknown" || r.destination!=="Unknown");
}
function prettyBytes(n:number) {
  if(n<1024) return `${n.toLocaleString()} B`;
  if(n<1024*1024) return `${(n/1024).toFixed(1)} KB`;
  return `${(n/1024/1024).toFixed(2)} MB`;
}

export default function Home() {
  const [rows,setRows]=useState<Row[]>(sample);
  const [query,setQuery]=useState("");
  const [protocol,setProtocol]=useState("ALL");
  const [fileName,setFileName]=useState("Sample traffic dataset");
  const [error,setError]=useState("");
  const [activeNav,setActiveNav]=useState("overview");
  const inputRef=useRef<HTMLInputElement>(null);

  const protocols=useMemo(()=>Array.from(new Set(rows.map(r=>r.protocol))).sort(),[rows]);
  const filtered=useMemo(()=>rows.filter(r=>(protocol==="ALL"||r.protocol===protocol) && [r.timestamp,r.source,r.destination,r.protocol,r.info,r.sourcePort,r.destinationPort].join(" ").toLowerCase().includes(query.toLowerCase())),[rows,protocol,query]);
  const totalBytes=rows.reduce((s,r)=>s+r.bytes,0);
  const sources=useMemo(()=>Object.entries(rows.reduce((a,r)=>{a[r.source]=(a[r.source]||0)+1;return a;},{} as Record<string,number>)).sort((a,b)=>b[1]-a[1]).slice(0,5),[rows]);
  const destinations=useMemo(()=>Object.entries(rows.reduce((a,r)=>{a[r.destination]=(a[r.destination]||0)+1;return a;},{} as Record<string,number>)).sort((a,b)=>b[1]-a[1]).slice(0,5),[rows]);
  const distribution=useMemo(()=>Object.entries(rows.reduce((a,r)=>{a[r.protocol]=(a[r.protocol]||0)+1;return a;},{} as Record<string,number>)).sort((a,b)=>b[1]-a[1]),[rows]);
  const alerts=useMemo(()=>{
    const counts=rows.reduce((a,r)=>{const k=`${r.source} → ${r.destination}`;a[k]=(a[k]||0)+1;return a;},{} as Record<string,number>);
    const repeated=Object.entries(counts).filter(([,n])=>n>=3);
    const unusual=rows.filter(r=>["23","445","3389"].includes(r.destinationPort) || ["23","445","3389"].includes(r.sourcePort));
    return [
      ...repeated.map(([pair,n])=>({title:"Repeated connection pattern",detail:`${pair} appears ${n} times in this dataset. Review if unexpected.`,level:"Review"})),
      ...(unusual.length?[{title:"Sensitive service port observed",detail:`${unusual.length} record(s) use port 23, 445, or 3389. This is a review hint, not proof of an attack.`,level:"Info"}]:[])
    ].slice(0,5);
  },[rows]);

  function goTo(section: string) {
    setActiveNav(section);
    if (section === "overview") { window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    document.getElementById(section)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function clearData() {
    if (!window.confirm("Clear all currently loaded traffic data? This cannot be undone.")) return;
    setRows([]); setFileName("No dataset loaded"); setQuery(""); setProtocol("ALL"); setError("");
    if (inputRef.current) inputRef.current.value = "";
    goTo("overview");
  }
  async function loadFile(file?:File) {
    if(!file)return;
    setError("");
    try {
      const content=await file.text();
      let parsed:any[];
      if(file.name.toLowerCase().endsWith(".json")) {
        const data=JSON.parse(content);
        parsed=Array.isArray(data)?data:(Array.isArray(data.packets)?data.packets:Array.isArray(data.records)?data.records:[]);
      } else if(file.name.toLowerCase().endsWith(".csv")) parsed=parseCsv(content);
      else throw new Error("Please choose a .csv or .json file.");
      const normalized=normalize(parsed);
      if(!normalized.length) throw new Error("No usable records found. Check the file columns and try again.");
      setRows(normalized);setFileName(file.name);setProtocol("ALL");setQuery("");
    } catch(e:any) {setError(e.message||"Could not read this file.");}
  }
  function exportCsv() {
    const header=["timestamp","source","destination","protocol","bytes","sourcePort","destinationPort","info"];
    const quote=(v:any)=>`"${String(v??"").replace(/"/g,'""')}"`;
    const csv=[header.join(","),...filtered.map(r=>header.map(k=>quote((r as any)[k])).join(","))].join("\n");
    const url=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));
    const a=document.createElement("a");a.href=url;a.download="network-analysis-results.csv";a.click();URL.revokeObjectURL(url);
  }

  return <main className="shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark">N</div><div><b>NetScope</b><small>TRAFFIC ANALYZER</small></div></div>
      <div className="side-label">WORKSPACE</div>
      <button className={`nav ${activeNav === "overview" ? "active" : ""}`} onClick={()=>goTo("overview")}><span>▦</span> Overview</button>
      <button className={`nav ${activeNav === "traffic-records" ? "active" : ""}`} onClick={()=>goTo("traffic-records")}><span>◉</span> Traffic records</button>
      <button className={`nav ${activeNav === "protocols" ? "active" : ""}`} onClick={()=>goTo("protocols")}><span>⌁</span> Protocols</button>
      <button className={`nav ${activeNav === "review-hints" ? "active" : ""}`} onClick={()=>goTo("review-hints")}><span>⚑</span> Review hints</button>
      <div className="side-bottom"><div className="status-dot"/> Local analysis active<small>Your files stay in this browser.</small></div>
    </aside>
    <section className="main">
      <header className="topbar"><div><div className="eyebrow">NETWORK INTELLIGENCE / OVERVIEW</div><h1>Traffic overview</h1><p>Explore packet records, protocols, endpoints, and review hints.</p></div><div className="top-actions"><span className="live"><i/> READY</span><button className="secondary" onClick={()=>{setRows(sample);setFileName("Sample traffic dataset");setQuery("");setProtocol("ALL");setError("");}}>Load sample</button><button className="danger" onClick={clearData} disabled={!rows.length}>Clear data</button></div></header>
      <section className="upload-card">
        <div className="upload-icon">↥</div><div className="upload-copy"><b>Analyze a traffic export</b><span>Choose a CSV or JSON file. Processing happens locally in your browser.</span><small>Supported: CSV / JSON · Common fields: time, source, destination, protocol, bytes, ports</small></div>
        <button className="primary" onClick={()=>inputRef.current?.click()}>Upload file</button>
        <input ref={inputRef} type="file" accept=".csv,.json,application/json,text/csv" hidden onChange={e=>loadFile(e.target.files?.[0])}/>
      </section>
      {error&&<div className="error">⚠ {error}</div>}
      <div className="dataset-line"><span>DATASET <b>{fileName}</b></span><span>{rows.length.toLocaleString()} records loaded</span></div>
      <section className="stats">
        <div className="stat"><div className="stat-head">PACKET RECORDS <span>▤</span></div><strong>{rows.length.toLocaleString()}</strong><small>Records in current dataset</small></div>
        <div className="stat"><div className="stat-head">TOTAL DATA <span>⇅</span></div><strong>{prettyBytes(totalBytes)}</strong><small>Sum of reported packet sizes</small></div>
        <div className="stat"><div className="stat-head">PROTOCOLS <span>◈</span></div><strong>{protocols.length}</strong><small>Unique protocol labels</small></div>
        <div className="stat"><div className="stat-head">UNIQUE ENDPOINTS <span>◎</span></div><strong>{new Set(rows.flatMap(r=>[r.source,r.destination])).size}</strong><small>Source and destination addresses</small></div>
      </section>
      <section className="grid-two">
        <div className="panel" id="protocols"><div className="panel-title"><div><h2>Protocol distribution</h2><p>Share of records by protocol</p></div><span className="tag">BY RECORD COUNT</span></div>
          {distribution.length? <div className="protocol-list">{distribution.map(([name,count])=><div className="protocol-row" key={name}><div className="protocol-name"><span className={`proto-dot ${name.toLowerCase().replace(/[^a-z]/g,"")}`}/>{name}<b>{count}</b></div><div className="bar-track"><div className="bar-fill" style={{width:`${count/rows.length*100}%`}}/></div><small>{(count/rows.length*100).toFixed(1)}%</small></div>)}</div>:<div className="empty">No records to display.</div>}
        </div>
        <div className="panel" id="review-hints"><div className="panel-title"><div><h2>Review hints</h2><p>Simple patterns worth checking manually</p></div><span className="tag amber">NOT VERDICTS</span></div>
          {alerts.length? <div className="alerts">{alerts.map((a,i)=><div className="alert" key={i}><span className="alert-icon">!</span><div><b>{a.title}</b><p>{a.detail}</p></div><em>{a.level}</em></div>)}</div>:<div className="empty success">No simple review patterns detected in this dataset.</div>}
          <div className="note">These hints are heuristic only. They do not establish malicious activity.</div>
        </div>
      </section>
      <section className="grid-two lower">
        <div className="panel"><div className="panel-title"><div><h2>Top source addresses</h2><p>Most frequent senders</p></div></div>{sources.map(([ip,n],i)=><div className="rank-row" key={ip}><span className="rank-num">{i+1}</span><b>{ip}</b><span className="rank-count">{n} records</span></div>)}</div>
        <div className="panel"><div className="panel-title"><div><h2>Top destinations</h2><p>Most frequent receivers</p></div></div>{destinations.map(([ip,n],i)=><div className="rank-row" key={ip}><span className="rank-num">{i+1}</span><b>{ip}</b><span className="rank-count">{n} records</span></div>)}</div>
      </section>
      <section className="panel records-panel" id="traffic-records"><div className="panel-title"><div><h2>Traffic records</h2><p>Search and filter the loaded dataset</p></div><button className="secondary" onClick={exportCsv}>↓ Export filtered CSV</button></div>
        <div className="filters"><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search IP, protocol, port, or details…"/><select value={protocol} onChange={e=>setProtocol(e.target.value)}><option value="ALL">All protocols</option>{protocols.map(p=><option key={p}>{p}</option>)}</select><span>{filtered.length} shown</span></div>
        <div className="table-wrap"><table><thead><tr><th>TIME</th><th>SOURCE</th><th>DESTINATION</th><th>PROTOCOL</th><th>BYTES</th><th>DETAILS</th></tr></thead><tbody>{filtered.slice(0,150).map((r,i)=><tr key={i}><td className="time">{r.timestamp}</td><td className="ip">{r.source}{r.sourcePort!=="—"&&<small>:{r.sourcePort}</small>}</td><td className="ip">{r.destination}{r.destinationPort!=="—"&&<small>:{r.destinationPort}</small>}</td><td><span className="protocol-pill">{r.protocol}</span></td><td>{r.bytes.toLocaleString()}</td><td className="details">{r.info||"—"}</td></tr>)}</tbody></table>{filtered.length>150&&<div className="table-foot">Showing first 150 records. Export CSV to get all filtered records.</div>}{!filtered.length&&<div className="empty">No matching records.</div>}</div>
      </section>
      <footer>NetScope · Browser-based traffic export analyzer <span>Use only with traffic data you are authorized to inspect.</span></footer>
    </section>
  </main>;
}
