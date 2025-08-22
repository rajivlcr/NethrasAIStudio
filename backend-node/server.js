// server.js
import express from "express";
import multer from "multer";
import fs from "fs";
import Replicate from "replicate";
import path from "path";
import dotenv from "dotenv";
dotenv.config();
import cors from "cors";
import { fileURLToPath } from "url";


const app = express();
const port = 4000;

// Convert ES module URL to __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Serve static files from uploads folder
app.use("/temp", express.static(path.join(__dirname, "uploads")));

app.use(cors({allowOrigin: true})); // Enable CORS for all origins
// Configure Multer for file uploads
const upload = multer({ dest: path.join(__dirname, "uploads/") });



// Initialize Replicate with your token
const replicate = new Replicate({
  auth: process.env.REPLICATE_API_TOKEN, // set your token in .env
});

// Define available filters (same as frontend)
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


// Replicate img2img route
app.post("/replicate-img2img", upload.single("image"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });
    const { filter_key } = req.body;

    // Build the prompt
    const prompt = FILTER_PROMPTS[filter_key] || "";

    // Construct a local URL for Replicate input
    const imagePath = `http://localhost:${port}/temp/${req.file.filename}`;

    console.log("Replicate payload:", { image: imagePath, prompt });

    // Call Replicate
    const output = await replicate.run("qwen/qwen-image-edit", {
      input: {
        image: imagePath,
        prompt,
        output_quality: 80,
      },
    });

    console.log("Replicate output:", output);

    // Return first output URL
    res.json({ output: output[0].url });
  } catch (err) {
    console.error("Replicate error:", err);
    res.status(500).json({ error: err.message, details: err });
  }
});

app.listen(port, () => {
  console.log(`Replicate Node.js backend running on port ${port}`);
});