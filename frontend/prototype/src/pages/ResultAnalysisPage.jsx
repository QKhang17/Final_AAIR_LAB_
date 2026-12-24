import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Brand from "../components/Brand";
import { useAuth } from "../context/AuthContext";
import { getRoleConfig } from "../config/roles";
import { api, pdfBlob } from "../services/api";
import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

GlobalWorkerOptions.workerSrc = workerUrl;

const val = r => r?.indicator_value ?? r?.label_value ?? r?.value ?? "";
const field = r => String(r?.field_key || r?.indicator_name || r?.label_name || "").trim().toLowerCase();
const label = s => String(s || "").replaceAll("_"," ").replace(/\b\w/g,c=>c.toUpperCase());
const norm = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[,.\s]/g,"");
const state = (a,b) => !a || !b ? "missing" : norm(val(a)) === norm(val(b)) && val(a) !== val(b) ? "format" : val(a) === val(b) ? "match" : "value";
const confidence = r => { const n=Number(r?.confidence); return Number.isFinite(n) ? Math.round(n <= 1 ? n*100 : n)+"%" : "—"; };

function PdfViewer({ documentId, page, active }) {
  const host = useRef(null);
  const [pdf, setPdf] = useState(null);
  const [error, setError] = useState("");
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const observer = new ResizeObserver(() => setWidth(element.clientWidth));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setPdf(null);
    setError("");
    if (!documentId) return;
    let cancelled = false;
    let loading;
    async function load() {
      try {
        const blob = await pdfBlob("/documents/" + documentId + "/file");
        const data = new Uint8Array(await blob.arrayBuffer());
        if (cancelled) return;
        loading = getDocument({ data, isEvalSupported: false, useWasm: false });
        const document = await loading.promise;
        if (!cancelled) setPdf({ document, id: documentId });
      } catch {
        if (!cancelled) setError("Unable to read the PDF file.");
      }
    }
    void load();
    return () => {
      cancelled = true;
      if (loading) void loading.destroy().catch(() => {});
    };
  }, [documentId]);

  useEffect(() => {
    if (!pdf || pdf.id !== documentId || width <= 20) return;
    let cancelled = false;
    let rendering;
    async function render() {
      try {
        const document = pdf.document;
        const current = await document.getPage(Math.max(1, Math.min(page, document.numPages)));
        const canvas = host.current?.querySelector("canvas");
        if (!canvas || cancelled) return;
        const base = current.getViewport({ scale: 1 });
        const viewport = current.getViewport({ scale: (width - 20) / base.width });
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        rendering = current.render({ canvas, viewport });
        await rendering.promise;
      } catch {
        if (!cancelled) setError("Unable to display the PDF page.");
      }
    }
    void render();
    return () => {
      cancelled = true;
      rendering?.cancel();
    };
  }, [pdf, documentId, page, width]);
  return <div className="analyst-pdf-wrap" ref={host}><div className="analyst-pdf-toolbar"><span className="material-symbols-outlined">picture_as_pdf</span><b>PDF viewer</b><span>Page {page}</span><span>Fit width</span></div>{error || !pdf || pdf.id !== documentId ?<div className="analyst-pdf-empty">{error||"Select a task with a PDF to view the source."}</div>:<div className="analyst-pdf-page"><canvas />{active?.bbox&&<div className="analyst-highlight analyst-highlight--a" style={{left:(Number(active.bbox.x)||0)*100+"%",top:(Number(active.bbox.y)||0)*100+"%",width:(Number(active.bbox.w)||.16)*100+"%",height:(Number(active.bbox.h)||.035)*100+"%"}}><small>A</small></div>}</div>}</div>;
}

function Row({ row, onPick, onNote }) {
  const s=state(row.a,row.b);
  return <div className={"analyst-compare-row analyst-compare-row--"+s}><div className="analyst-field"><b>{label(row.key)}</b><small>{row.key}</small><span className={"analyst-state analyst-state--"+s}>{s==="match"?"Match":s==="format"?"Different format":s==="missing"?"Missing from one model":"Different value"}</span></div>{[row.a,row.b].map((r,i)=><button aria-label={`Select result ${i ? 'B' : 'A'} for ${label(row.key)}`} className={"analyst-value analyst-value--"+(i?"b":"a")} disabled={!r} onClick={()=>r&&onPick(r)} key={i} type="button"><span>{r?val(r):"No result"}</span><small>{r?"Page "+(r.source_page||"—")+" · "+confidence(r):"—"}</small></button>)}<div className="analyst-row-actions"><span aria-hidden="true">{s==="match"?"✓":"!"}</span><button aria-label={`Open note for ${label(row.key)}`} onClick={()=>onNote(row)} type="button" title="Open note"><span className="material-symbols-outlined" aria-hidden="true">sticky_note_2</span></button></div></div>;
}

export default function ResultAnalysisPage() {
  const {user,logout}=useAuth(), navigate=useNavigate(), config=getRoleConfig(user.role);
  const [tasks,setTasks]=useState([]),[documents,setDocuments]=useState([]),[taskId,setTaskId]=useState(""),[results,setResults]=useState([]),[aKey,setAKey]=useState(""),[bKey,setBKey]=useState(""),[active,setActive]=useState(null),[page,setPage]=useState(1),[error,setError]=useState(""),[busy,setBusy]=useState(false),[analyzed,setAnalyzed]=useState(false),[note,setNote]=useState(null),[showDiff,setShowDiff]=useState(false),[noteType,setNoteType]=useState("wrong_value"),[corrected,setCorrected]=useState(""),[explanation,setExplanation]=useState(""),[collapsed,setCollapsed]=useState(()=>window.localStorage.getItem("aair:result-analyst:documents-collapsed")==="1");
  const notes = useRef(new Map());
  const retrying = useRef(false);
  const [runningCorrection, setRunningCorrection] = useState(false);
  const [resultVersion, setResultVersion] = useState(0);
  const [statusMessage, setStatusMessage] = useState("");
  useEffect(()=>{window.localStorage.setItem("aair:result-analyst:documents-collapsed",collapsed?"1":"0")},[collapsed]);
  useEffect(()=>{const button=document.querySelector(".analyst-layout .document-drawer__head button");if(button){button.setAttribute("aria-label",collapsed?"Expand Documents panel":"Collapse Documents panel");button.setAttribute("aria-expanded",String(!collapsed))}},[collapsed]);
  useEffect(()=>{let mounted=true;setTasks([]);setDocuments([]);setTaskId("");setResults([]);setActive(null);setError("");Promise.all([api("/tasks?type=AI"),api("/documents")]).then(([t,d])=>{if(!mounted)return;const nextTasks=Array.isArray(t?.data)?t.data:[];setTasks(nextTasks);setDocuments(Array.isArray(d?.data)?d.data:[]);if(nextTasks[0])setTaskId(String(nextTasks[0].id))}).catch(e=>{if(!mounted)return;setError(e.message);setTasks([]);setDocuments([]);setResults([])});return()=>{mounted=false}},[]);
  const task=tasks.find(t=>String(t.id)===taskId), documentId=task?.document_id, document=documents.find(d=>String(d.id)===String(documentId));
  const models=useMemo(()=>[...new Map(results.map(r=>{const k=(r.provider||"AI")+"::"+(r.model||"model");return [k,{key:k,provider:r.provider||"AI",model:r.model||"model"}]})).values()],[results]);
  const modelA=models.find(m=>m.key===aKey)||models[0],modelB=models.find(m=>m.key===bKey)||models[1]||models[0];
  const rows=useMemo(()=>{const a=new Map(results.filter(r=>(r.provider||"AI")+"::"+(r.model||"model")===modelA?.key).map(r=>[field(r),r])),b=new Map(results.filter(r=>(r.provider||"AI")+"::"+(r.model||"model")===modelB?.key).map(r=>[field(r),r]));return [...new Set([...a.keys(),...b.keys()])].map(k=>({key:k,a:a.get(k),b:b.get(k)}))},[results,modelA,modelB]);
  const differences=rows.filter(r=>state(r.a,r.b)!=="match"),visible=showDiff?differences:rows;
  useEffect(()=>{let mounted=true;setResults([]);setAKey("");setBKey("");setActive(null);setAnalyzed(false);setNote(null);if(!taskId){setBusy(false);return()=>{mounted=false}}setBusy(true);api("/tasks/"+taskId+"/ai-results").then(r=>{if(!mounted)return;setResults(Array.isArray(r?.data)?r.data:[])}).catch(e=>{if(!mounted)return;setError(e.message);setResults([])}).finally(()=>{if(mounted)setBusy(false)});return()=>{mounted=false}},[taskId, resultVersion]);
  useEffect(()=>{setAKey(k=>k||modelA?.key||"");setBKey(k=>k||modelB?.key||"")},[modelA,modelB]);
  const pick = result => {
    setActive(result);
    setPage(Number(result.source_page) || 1);
    setAnalyzed(true);
  };
  const noteKey = key => JSON.stringify([taskId, modelA?.key, modelB?.key, key]);
  const openNote = row => {
    const saved = notes.current.get(noteKey(row.key));
    setNote(row);
    setNoteType(saved?.type ?? "wrong_value");
    setCorrected(saved?.value ?? val(row.a || row.b));
    setExplanation(saved?.explanation ?? "");
  };
  const saveNote = () => {
    if (!note) return;
    notes.current.set(noteKey(note.key), { type: noteType, value: corrected, explanation });
    setNote(null);
    setStatusMessage("Note saved for this session.");
  };
  const retry = async () => {
    if (!taskId || !note || busy || retrying.current) return;
    retrying.current = true;
    setRunningCorrection(true);
    setError("");
    setStatusMessage("");
    try {
      await api(`/tasks/${taskId}/run-ai`, {
        method: "POST",
        body: JSON.stringify({
          provider: modelA?.provider || "Gemini",
          prompt: `Recheck field ${note.key}; return value, source_page, source_label, confidence.`
        })
      });
      setStatusMessage("Rerun complete. Loading new results.");
      setResultVersion(version => version + 1);
    } catch (error) {
      setError(error.message);
    } finally {
      retrying.current = false;
      setRunningCorrection(false);
    }
  };
  return <div className="analysis-shell" style={{"--role-accent":config.accent}}><header className="analysis-topbar"><div className="analysis-brand"><Brand/></div><nav className="analysis-nav"><Link to={config.route}>Dashboard</Link><Link to={config.route+"/data"}>View ALL</Link><span className="analysis-nav__active">analysis</span></nav><div className="analysis-account"><b>{user.username.slice(0,2).toUpperCase()}</b><span>{user.username}<small>RESULT ANALYST</small></span><button onClick={async()=>{if(!window.confirm("Log out of the system?"))return;if(await logout())navigate("/login",{replace:true});else window.alert("Unable to log out. Please try again.")}} type="button">Log out</button></div></header><div className="analysis-sessionbar"><div><span>SESSION</span><strong>{task?.session_name||"No task selected"}</strong></div><div><span>TYPE</span><strong>AI ONLY</strong></div><label>Task<select disabled={runningCorrection} value={taskId} onChange={e=>{setTaskId(e.target.value);setActive(null);setPage(1)}}><option value="">Select a task</option>{tasks.map(t=><option key={t.id} value={t.id}>{t.document_title||"Task #"+t.id}</option>)}</select></label><button className="analyze-button" disabled={busy||models.length<2} onClick={()=>setAnalyzed(true)} type="button">Analyze</button></div><div className="analysis-layout analyst-layout"><aside className={"document-drawer "+(collapsed?"document-drawer--collapsed":"")}><div className="document-drawer__head"><span>Documents</span><button onClick={()=>setCollapsed(!collapsed)} type="button">‹</button></div><div className="document-drawer__list">{documents.map(d=><button className={String(d.id)===String(documentId)?"document-drawer__item document-drawer__item--active":"document-drawer__item"} key={d.id} disabled={runningCorrection} type="button" onClick={()=>{const t=tasks.find(x=>String(x.document_id)===String(d.id));if(t)setTaskId(String(t.id))}}>{d.title||d.original_name}</button>)}</div></aside><section className="analysis-pdf-panel"><div className="analysis-panel-title"><strong>{document?.title||document?.original_name||"No document selected"}</strong><span>Page {page}</span></div><PdfViewer documentId={documentId||""} page={page} active={active}/></section><section className="analyst-comparison"><div className="analyst-comparison-head"><div><b className="analyst-dot analyst-dot--a"/>Model A <select value={aKey} onChange={e=>setAKey(e.target.value)}>{models.map(m=><option key={m.key} value={m.key}>{m.provider} · {m.model}</option>)}</select></div><div><b className="analyst-dot analyst-dot--b"/>Model B <select value={bKey} onChange={e=>setBKey(e.target.value)}>{models.map(m=><option key={m.key} value={m.key}>{m.provider} · {m.model}</option>)}</select></div><label><input type="checkbox" checked={showDiff} onChange={e=>setShowDiff(e.target.checked)}/> Show differences only</label></div><div className="analyst-comparison-summary"><strong>{analyzed?differences.length:"—"} differences</strong><span>{rows.length} indicators · select a value to go to its source page</span></div><div className="analyst-table-head"><span>Indicator</span><span>Model A</span><span>Model B</span><span>Actions</span></div><div className="analyst-table-body">{visible.map(r=><Row key={r.key} row={r} onPick={pick} onNote={openNote}/>)}</div></section></div><div className="analysis-status"><span role="status">{statusMessage}</span>{error&&<span className="analysis-alert" role="alert">{error}</span>}{!error&&!busy&&!taskId&&<span className="analysis-alert">No task data available.</span>}<span>↑↓ to navigate · N for next difference · Analyze to confirm comparison</span></div>{note&&<aside className="analysis-note"><div className="analysis-note__head"><strong>NOTE · {label(note.key)}</strong><button aria-label="Close note" onClick={()=>setNote(null)} type="button">×</button></div><div className="analysis-note__compare"><div><span>{modelA?.provider||"A"}</span><b>{val(note.a)||"Missing"}</b></div><div><span>{modelB?.provider||"B"}</span><b>{val(note.b)||"Missing"}</b></div></div><label>Error type<select value={noteType} onChange={e=>setNoteType(e.target.value)}><option value="wrong_value">Wrong value</option><option value="wrong_page">Wrong source page</option><option value="missing">Missing indicator</option><option value="format">Wrong format</option></select></label><label>Correct value<input value={corrected} onChange={e=>setCorrected(e.target.value)}/></label><label>Explanation<textarea value={explanation} onChange={e=>setExplanation(e.target.value)}/></label><button className="note-primary" disabled={busy || runningCorrection} aria-busy={runningCorrection} onClick={retry} type="button">{runningCorrection ? "Rerunning…" : "Rerun indicator"}</button><button className="note-secondary" onClick={saveNote} type="button">Save note for this session</button></aside>}</div>;
}
