import io
import os
import random
import base64
from typing import Optional
import json
import torch
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from PIL import Image
import replicate

from .filters import FILTERS, CATEGORIES
from diffusers import (
    StableDiffusionPipeline,
    StableDiffusionImg2ImgPipeline,
    StableDiffusionInpaintPipeline,
)

APP_TITLE = "AI Photo Studio - SD v3.5 + Replicate"
LOCAL_MODEL_DIR = os.getenv("LOCAL_MODEL_DIR", r"C:\Users\rajiv\models\stable-diffusion-3-5")
HUB_REPO_ID = os.getenv("HUB_REPO_ID", "stabilityai/stable-diffusion-3.5")
HF_TOKEN = os.getenv("HF_TOKEN", None)
REPLICATE_TOKEN = os.getenv("REPLICATE_TOKEN", None)

app = FastAPI(title=APP_TITLE)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

device = "cuda" if torch.cuda.is_available() else "cpu"
dtype = torch.float16 if device == "cuda" else torch.float32

_text2img = None
_img2img = None
_inpaint = None

FILTER_PROMPTS = {
    "business": "professional attire, suit and tie, realistic, studio lighting, high resolution",
    "smart_casual": "smart casual clothing, relaxed but professional, realistic, indoor setting",
    "casual": "casual outfit, comfortable clothing, realistic, outdoor lighting",
    "social": "trendy clothing, fashionable, social gathering, realistic, vibrant colors",
    "bokeh": "portrait with bokeh background, shallow depth of field, cinematic lighting",
    "black_white": "black and white photography, high contrast, detailed",
    "cinematic": "cinematic style, dramatic lighting, high quality, realistic",
    "pastel": "soft pastel colors, dreamy lighting, gentle tones",
    "vintage": "vintage style, retro colors, film grain, soft focus",
    "watercolor": "watercolor painting style, soft brush strokes, vibrant colors",
    "cartoon": "cartoon style, simplified features, colorful, fun",
    "sketch": "pencil sketch, hand-drawn, detailed shading",
    "attire_suit": "person in formal suit, professional, realistic",
    "attire_casual": "person in casual clothing, relaxed pose, realistic",
    "attire_ethnic_formal": "person in ethnic formal attire, traditional, realistic",
    "golden_hour": "golden hour lighting, warm tones, soft shadows, realistic",
    "neon": "neon lighting, futuristic, cyberpunk style, vibrant colors",
    "glitch": "glitch art effect, distorted, futuristic, digital",
    "anime": "anime style, detailed character, vibrant colors, dynamic pose",
    "pop_art": "pop art style, bold colors, graphic, stylized"
}

def _resolve_model_path():
    if os.path.exists(LOCAL_MODEL_DIR) and os.path.isdir(LOCAL_MODEL_DIR):
        return LOCAL_MODEL_DIR
    return HUB_REPO_ID

def _load_pipelines():
    global _text2img, _img2img, _inpaint
    model_ref = _resolve_model_path()
    common = dict(torch_dtype=dtype, use_safetensors=True)
    auth = {}
    if model_ref == HUB_REPO_ID and HF_TOKEN:
        auth["use_auth_token"] = HF_TOKEN
    _text2img = StableDiffusionPipeline.from_pretrained(model_ref, **common, **auth).to(device)
    _img2img = StableDiffusionImg2ImgPipeline.from_pretrained(model_ref, **common, **auth).to(device)
    _inpaint = StableDiffusionInpaintPipeline.from_pretrained(model_ref, **common, **auth).to(device)

def _ensure():
    if any(p is None for p in (_text2img, _img2img, _inpaint)):
        _load_pipelines()

def _pil_from_upload(u: UploadFile) -> Image.Image:
    try:
        return Image.open(u.file).convert("RGB")
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid image: {e}")

def _apply_filter(base: str, key: Optional[str]) -> str:
    if key and key in FILTER_PROMPTS:
        return f"{base}, {FILTER_PROMPTS[key]}"
    return base

@app.get("/health")
def health():
    return {
        "status": "ok",
        "device": device,
        "model_source": "local" if _resolve_model_path() == LOCAL_MODEL_DIR else "hub",
    }

@app.get("/filters")
def filters():
    return {"filters": FILTERS, "categories": CATEGORIES}

@app.post("/txt2img")
def txt2img(
    prompt: str = Form(...),
    filter_key: Optional[str] = Form(None),
    negative_prompt: Optional[str] = Form("low quality, blurry, watermark, text, logo, jpeg artifacts"),
    width: int = Form(512),
    height: int = Form(512),
    guidance_scale: float = Form(7.5),
    steps: int = Form(30),
    seed: Optional[int] = Form(None),
):
    _ensure()
    g = torch.Generator(device=device)
    seed = seed or random.randint(0, 2**31 - 1)
    g.manual_seed(seed)
    full = _apply_filter(prompt, filter_key)

    img = _text2img(
        prompt=full,
        negative_prompt=negative_prompt,
        width=width,
        height=height,
        guidance_scale=guidance_scale,
        num_inference_steps=steps,
        generator=g,
    ).images[0]

    buf = io.BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)
    return StreamingResponse(buf, media_type="image/png", headers={"X-Seed": str(seed)})

@app.post("/img2img")
def img2img(
    image: UploadFile = File(...),
    prompt: str = Form(""),
    filter_key: Optional[str] = Form(None),
    strength: float = Form(0.6),
    guidance_scale: float = Form(7.5),
    steps: int = Form(30),
    seed: Optional[int] = Form(None),
):
    _ensure()
    init = _pil_from_upload(image)
    g = torch.Generator(device=device)
    seed = seed or random.randint(0, 2**31 - 1)
    g.manual_seed(seed)
    full = _apply_filter(prompt, filter_key)

    out = _img2img(
        image=init,
        prompt=full,
        strength=strength,
        guidance_scale=guidance_scale,
        num_inference_steps=steps,
        generator=g,
    ).images[0]

    buf = io.BytesIO()
    out.save(buf, format="PNG")
    buf.seek(0)
    return StreamingResponse(buf, media_type="image/png", headers={"X-Seed": str(seed)})

@app.post("/inpaint")
def inpaint(
    image: UploadFile = File(...),
    mask: UploadFile = File(...),
    prompt: str = Form(...),
    filter_key: Optional[str] = Form(None),
    guidance_scale: float = Form(7.5),
    steps: int = Form(30),
    seed: Optional[int] = Form(None),
):
    _ensure()
    init = _pil_from_upload(image)
    mask_img = _pil_from_upload(mask).convert("L")
    g = torch.Generator(device=device)
    seed = seed or random.randint(0, 2**31 - 1)
    g.manual_seed(seed)
    full = _apply_filter(prompt, filter_key)

    out = _inpaint(
        image=init,
        mask_image=mask_img,
        prompt=full,
        guidance_scale=guidance_scale,
        num_inference_steps=steps,
        generator=g,
    ).images[0]

    buf = io.BytesIO()
    out.save(buf, format="PNG")
    buf.seek(0)
    return StreamingResponse(buf, media_type="image/png", headers={"X-Seed": str(seed)})

# --- Replicate integration ---
import base64
import json

@app.post("/replicate-img2img")
def replicate_img2img(
    image: UploadFile = File(...),
    filter_key: str = Form(...)
):
    if REPLICATE_TOKEN is None:
        raise HTTPException(status_code=400, detail="Replicate API token not set")

    init = _pil_from_upload(image)
    buf = io.BytesIO()
    init.save(buf, format="PNG")
    buf.seek(0)

    image_base64 = base64.b64encode(buf.getvalue()).decode("utf-8")
    prompt_text = FILTER_PROMPTS.get(filter_key, "")

    # --- Log the payload ---
    payload = {
        "version": "b6d3a1f49f7c1c1ff70c9f9b3f9e1a2e2b3c4d5f6a7b8c9d0e1f2a3b4c5d6e7f",
        "input": {
            "image": f"data:image/png;base64,{image_base64}",
            "prompt": prompt_text
        }
    }
    print("Replicate payload:", json.dumps(payload)[:500], "...")  # logs first 500 chars

    headers = {
        "Authorization": f"Token {REPLICATE_TOKEN}",
        "Content-Type": "application/json"
    }

    resp = requests.post("https://api.replicate.com/v1/predictions", json=payload, headers=headers)
    if resp.status_code != 201:
        raise HTTPException(status_code=resp.status_code, detail=resp.text)

    return resp.json()
