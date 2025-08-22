import { useState } from "react";

export default function Img2Img({ filters, categories, onGenerate, busy }) {
  const [prompt, setPrompt] = useState("");
  const [filterKey, setFilterKey] = useState("");
  const [file, setFile] = useState(null);
  const [strength, setStrength] = useState(0.6);
  const [steps, setSteps] = useState(30);

  return (
    <div>
      <div style={{display:"grid", gridTemplateColumns:"1fr 1fr", gap:12}}>
        <input
          style={{padding:10, border:"1px solid #ddd", borderRadius:8}}
          placeholder="Describe the transformation (e.g., add studio lighting)"
          value={prompt}
          onChange={(e)=>setPrompt(e.target.value)}
        />
        <input
          type="file"
          accept="image/*"
          onChange={(e)=>setFile(e.target.files?.[0] || null)}
          style={{padding:10, border:"1px solid #ddd", borderRadius:8}}
        />
      </div>
      <div style={{display:"flex", gap:8, marginTop:8, flexWrap:"wrap"}}>
        <select
          style={{minWidth:220, padding:10, border:"1px solid #ddd", borderRadius:8}}
          value={filterKey}
          onChange={(e)=>setFilterKey(e.target.value)}
        >
          <option value="">No Filter</option>
          {Object.entries(categories || {}).map(([cat, keys]) => (
            <optgroup key={cat} label={cat}>
              {keys.map(k => <option key={k} value={k}>{k}</option>)}
            </optgroup>
          ))}
        </select>

        <label style={{display:"flex", alignItems:"center", gap:6}}>
          Strength
          <input type="number" min="0" max="1" step="0.05" value={strength}
            onChange={(e)=>setStrength(e.target.value)} style={{width:90, padding:8, border:"1px solid #ddd", borderRadius:8}} />
        </label>

        <label style={{display:"flex", alignItems:"center", gap:6}}>
          Steps
          <input type="number" min="10" max="100" step="1" value={steps}
            onChange={(e)=>setSteps(e.target.value)} style={{width:90, padding:8, border:"1px solid #ddd", borderRadius:8}} />
        </label>

        <button
          disabled={busy || !prompt || !file}
          style={{padding:"10px 14px", borderRadius:8, border:"none", background: busy? "#999":"#059669", color:"#fff"}}
          onClick={()=>onGenerate(prompt, file, filterKey, Number(steps), Number(strength))}
        >
          {busy ? "Working..." : "Run Img2Img"}
        </button>
      </div>
      {filterKey && filters?.[filterKey] && (
        <p style={{marginTop:8, color:"#666"}}><b>Filter:</b> {filters[filterKey]}</p>
      )}
    </div>
  );
}
