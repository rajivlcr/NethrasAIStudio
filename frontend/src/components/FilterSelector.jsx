import { useState } from "react";

export default function FilterSelector({ filters, categories, onGenerate, busy }) {
  const [prompt, setPrompt] = useState("");
  const [filterKey, setFilterKey] = useState("");

  return (
    <div>
      <div style={{display:"flex", gap:8, flexWrap:"wrap"}}>
        <input
          style={{flex:"1 1 320px", padding:10, border:"1px solid #ddd", borderRadius:8}}
          placeholder="Describe the photo you want (e.g., professional headshot in studio light)"
          value={prompt}
          onChange={(e)=>setPrompt(e.target.value)}
        />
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
          {Object.keys(categories||{}).length===0 &&
            Object.keys(filters||{}).map(k => <option key={k} value={k}>{k}</option>)
          }
        </select>
        <button
          disabled={busy || !prompt}
          style={{padding:"10px 14px", borderRadius:8, border:"none", background: busy? "#999":"#2563eb", color:"#fff"}}
          onClick={()=>onGenerate(prompt, filterKey)}
        >
          {busy ? "Generating..." : "Generate"}
        </button>
      </div>
      {filterKey && filters?.[filterKey] && (
        <p style={{marginTop:8, color:"#666"}}><b>Filter:</b> {filters[filterKey]}</p>
      )}
    </div>
  );
}
