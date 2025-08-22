// replicateImg2Img.js (ESM)
const REPLICATE_TOKEN = process.env.REPLICATE_API_TOKEN; // set in Lambda env

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type,Authorization",
  "Access-Control-Allow-Methods": "OPTIONS,POST,GET",
};

export const replicateImg2Img = async (event) => {
  // Preflight
  if (event.httpMethod === "OPTIONS") {
    console.log("🟡 OPTIONS preflight");
    return { statusCode: 200, headers: corsHeaders };
  }

  try {
    if (!REPLICATE_TOKEN) {
      console.error("❌ Missing REPLICATE_API_TOKEN");
      return {
        statusCode: 500,
        headers: corsHeaders,
        body: JSON.stringify({ error: "Server not configured (missing token)" }),
      };
    }

    console.log("👉 Incoming event meta:", {
      method: event.httpMethod,
      path: event.rawPath || event.path,
      hasBody: !!event.body,
      isBase64Encoded: event.isBase64Encoded,
    });

    const bodyText = event.body || "{}";
    const bodyJson = JSON.parse(bodyText);
    const { image, prompt } = bodyJson;

    console.log("👉 Parsed keys:", Object.keys(bodyJson));
    console.log("👉 Prompt (first 80):", (prompt || "").slice(0, 80));
    console.log("👉 Image is data URL:", typeof image === "string" && image.startsWith("data:"));

    if (!image || !prompt) {
      console.warn("⚠️ Missing image or prompt");
      return {
        statusCode: 400,
        headers: corsHeaders,
        body: JSON.stringify({ error: "Missing image or prompt" }),
      };
    }

    // 1) Create prediction
    const createRes = await fetch(
      "https://api.replicate.com/v1/models/qwen/qwen-image-edit/predictions",
      {
        method: "POST",
        headers: {
          Authorization: `Token ${REPLICATE_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          input: {
            image,                 // data URL string
            prompt,                // mapped filter prompt
            output_quality: 90,
          },
        }),
      }
    );

    const createText = await createRes.text();
    console.log("📩 Create prediction status:", createRes.status, createRes.statusText);
    if (!createRes.ok) {
      console.error("❌ Create prediction error body:", createText);
      return {
        statusCode: 502,
        headers: corsHeaders,
        body: JSON.stringify({ error: `Replicate create failed: ${createText}` }),
      };
    }

    const created = JSON.parse(createText);
    const predId = created?.id;
    console.log("✅ Prediction created:", predId);

    // 2) Poll until done
    const pollUrl = `https://api.replicate.com/v1/predictions/${predId}`;
    let finalUrl = null;
    let status = created?.status;

    const startedAt = Date.now();
    const timeoutMs = 120000; // 2 minutes
    const delay = (ms) => new Promise((r) => setTimeout(r, ms));

    while (true) {
      const now = Date.now();
      if (now - startedAt > timeoutMs) {
        console.error("⏳ Timeout waiting for Replicate");
        return {
          statusCode: 504,
          headers: corsHeaders,
          body: JSON.stringify({ error: "Timeout waiting for Replicate result" }),
        };
      }

      const pollRes = await fetch(pollUrl, {
        headers: { Authorization: `Token ${REPLICATE_TOKEN}` },
      });
      const pollText = await pollRes.text();
      if (!pollRes.ok) {
        console.error("❌ Poll error:", pollText);
        return {
          statusCode: 502,
          headers: corsHeaders,
          body: JSON.stringify({ error: `Replicate poll failed: ${pollText}` }),
        };
      }

      const polled = JSON.parse(pollText);
      status = polled?.status;
      console.log("🔁 Status:", status);

      if (status === "succeeded") {
        const out = polled?.output;
        if (Array.isArray(out) && out.length) {
          finalUrl = out[out.length - 1]; // last image URL
        }
        break;
      }

      if (status === "failed" || status === "canceled") {
        console.error("❌ Replicate failed:", polled?.error || "(no error)");
        return {
          statusCode: 502,
          headers: corsHeaders,
          body: JSON.stringify({ error: polled?.error || "Prediction failed" }),
        };
      }

      await delay(1500);
    }

    if (!finalUrl) {
      console.error("❌ No output URL from Replicate");
      return {
        statusCode: 502,
        headers: corsHeaders,
        body: JSON.stringify({ error: "No image URL returned" }),
      };
    }

    console.log("🏁 Final image URL:", finalUrl);

    return {
      statusCode: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      body: JSON.stringify({ image: finalUrl }),
    };
  } catch (err) {
    console.error("💥 Handler error:", err);
    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({ error: err.message }),
    };
  }
};
