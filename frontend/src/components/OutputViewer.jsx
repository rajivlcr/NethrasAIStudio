export default function OutputViewer({ image }) {
  if (!image) return null;
  return (
    <div style={{border:"1px solid #eee", padding:16, borderRadius:12, boxShadow:"0 1px 4px rgba(0,0,0,0.05)"}}>
      <h2 style={{marginTop:0}}>Output</h2>
      <img src={image} alt="Output" style={{maxWidth:"100%", borderRadius:12, border:"1px solid #ddd"}} />
      <div style={{marginTop:8}}>
        <a href={image} download="output.png">Download PNG</a>
      </div>
    </div>
  );
}
