import React, { useState } from "react";

const API_BASE = "https://2r9opuyxf3.execute-api.ap-south-1.amazonaws.com";
const API_PATH = "/replicate-img2img";

const FILTER_PROMPTS = {
  business: "professional attire, suit and tie, realistic, studio lighting, high resolution",
  smart_casual: "smart casual clothing, relaxed but professional, realistic, indoor setting",
  casual: "casual outfit, comfortable clothing, realistic, outdoor lighting",
  social: "trendy clothing, fashionable, social gathering, realistic, vibrant colors",
  bokeh: "portrait with bokeh background, shallow depth of field, cinematic lighting",
  black_white: "black and white photography, high contrast, detailed",
  cinematic: "cinematic style, dramatic lighting, high quality, realistic",
  pastel: "soft pastel colors, dreamy lighting, gentle tones",
  vintage: "vintage style, retro colors, film grain, soft focus",
  watercolor: "watercolor painting style, soft brush strokes, vibrant colors",
  cartoon: "cartoon style, simplified features, colorful, fun",
  sketch: "pencil sketch, hand-drawn, detailed shading",
  attire_suit: "person in formal suit, professional, realistic",
  attire_casual: "person in casual clothing, relaxed pose, realistic",
  attire_ethnic_formal: "person in ethnic formal attire, traditional, realistic",
  golden_hour: "golden hour lighting, warm tones, soft shadows, realistic",
  neon: "neon lighting, futuristic, cyberpunk style, vibrant colors",
  glitch: "glitch art effect, distorted, futuristic, digital",
  anime: "anime style, detailed character, vibrant colors, dynamic pose",
  pop_art: "pop art style, bold colors, graphic, stylized",
};

export default function App() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [selectedFilter, setSelectedFilter] = useState("");
  const [imagePreview, setImagePreview] = useState(null);
  const [resultImage, setResultImage] = useState(null);
  const [loading, setLoading] = useState(false);

  const filters = Object.keys(FILTER_PROMPTS);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const fileToDataUrl = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  const handleGenerate = async () => {
    if (!selectedFile) return alert("Please upload an image first.");
    if (!selectedFilter) return alert("Please select a filter.");

    try {
      setLoading(true);
      setResultImage(null);

      const imageDataUrl = await fileToDataUrl(selectedFile);
      const prompt = FILTER_PROMPTS[selectedFilter];

      const endpoint = `${API_BASE}${API_PATH}`;
      const payload = { image: imageDataUrl, prompt };

      console.log("👉 Sending POST:", endpoint);
      console.log("👉 Payload (prompt):", prompt);
      console.log("👉 Payload (image prefix):", imageDataUrl.slice(0, 50) + "...");

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const text = await res.text();
      console.log("👉 Raw response text:", text);

      let data = {};
      try {
        data = JSON.parse(text || "{}");
      } catch (e) {
        console.error("❌ Failed to parse JSON:", e);
        alert("Non-JSON response from backend. Check CloudWatch logs.");
        return;
      }

      if (!res.ok) {
        console.error("❌ Backend error:", data);
        alert(data?.error || "Backend error");
        return;
      }

      if (data?.image) {
        console.log("✅ Output URL:", data.image);
        setResultImage(data.image);
      } else {
        console.warn("⚠️ No image in response");
        alert("No image URL returned. Check backend logs.");
      }
    } catch (err) {
      console.error("💥 Request failed:", err);
      alert("Network or server error. Check console.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">AI Image Transformer</h1>

      <div className="space-y-4">
        <div>
          <label className="block font-medium mb-1">Upload image</label>
          <input type="file" accept="image/*" onChange={handleFileChange} />
          {imagePreview && (
            <img
              src={imagePreview}
              alt="preview"
              className="mt-3 w-48 h-48 object-cover rounded shadow"
            />
          )}
        </div>

        <div>
          <label className="block font-medium mb-1">Choose Filter</label>
          <select
            className="border rounded p-2 w-full"
            value={selectedFilter}
            onChange={(e) => setSelectedFilter(e.target.value)}
          >
            <option value="">-- Select --</option>
            {filters.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </div>

        <button
          className="px-4 py-2 bg-blue-600 text-white rounded disabled:opacity-50"
          onClick={handleGenerate}
          disabled={loading}
        >
          {loading ? "Generating..." : "Generate"}
        </button>
      </div>

      {resultImage && (
        <div className="mt-6">
          <h2 className="text-lg font-semibold mb-2">Result</h2>
          <img src={resultImage} alt="result" className="w-full rounded shadow" />
          <div className="mt-2 flex gap-3">
            <a
              href={resultImage}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 underline"
            >
              Open in new tab
            </a>
            <a
              href={resultImage}
              download="generated.png"
              className="px-3 py-1 bg-green-600 text-white rounded"
            >
              Download
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
