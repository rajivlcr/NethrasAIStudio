# Predefined style snippets appended to the prompt
FILTERS = {
    # Professional / Business
    "business": "professional corporate headshot, studio lighting, 85mm lens look, crisp details, neutral background, linkedin profile photo",
    "smart_casual": "confident portrait, smart casual outfit, soft key light, blurred background, lifestyle headshot",
    "bokeh": "portrait with dreamy bokeh background, shallow depth of field, creamy highlights, photo studio quality",
    "black_white": "dramatic black and white portrait, high contrast, softbox lighting, subtle film grain",

    # Social Media
    "cinematic": "cinematic portrait, teal and orange color grading, rim light, epic mood",
    "pastel": "soft pastel color grade, airy tones, flattering skin, natural light look",
    "vintage": "vintage film portrait, kodak portra feel, warm tones, subtle grain",

    # Artistic / Creative
    "watercolor": "watercolor painting style, soft edges, paper texture, gentle washes",
    "cartoon": "clean cartoon style, bold outlines, flat shading, vibrant palette",
    "sketch": "pencil sketch style, cross hatching, paper texture, monochrome",

    # Fashion / Attire (prompt-only; for attire-only edits, supply a clothing mask to /inpaint)
    "attire_suit": "wearing a tailored navy business suit with white shirt and subtle tie, fashion editorial lighting",
    "attire_casual": "wearing a casual crewneck t-shirt and denim jacket, relaxed modern style",
    "attire_ethnic_formal": "wearing elegant traditional formal attire with refined textile detail",

    # Special Effects
    "golden_hour": "glowing golden hour lighting, warm backlight, sun flare, cinematic tones",
    "neon": "neon rim light, colorful cyberpunk ambience, moody shadows",
    "glitch": "subtle vhs glitch aesthetic, chromatic aberration, retro-futuristic",

    # Fun / Trendy
    "anime": "anime portrait style, smooth shading, expressive eyes, studio background",
    "pop_art": "pop art portrait, halftone dots, bold primary colors, comic feel"
}

CATEGORIES = {
    "Professional / Business": ["business", "smart_casual", "bokeh", "black_white"],
    "Social Media": ["cinematic", "pastel", "vintage"],
    "Artistic / Creative": ["watercolor", "cartoon", "sketch"],
    "Fashion / Attire": ["attire_suit", "attire_casual", "attire_ethnic_formal"],
    "Special Effects": ["golden_hour", "neon", "glitch"],
    "Fun / Trendy": ["anime", "pop_art"]
}
