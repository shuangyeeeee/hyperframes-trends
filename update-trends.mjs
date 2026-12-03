#!/usr/bin/env node
/**
 * GitHub Actions Trend Updater (Zero Dependencies, Node 20+)
 * Calls OpenAI Responses API with web_search_preview to update trends.json
 * with the latest HyperFrames, Instagram Reels, and TikTok typography/packaging trends.
 */
import fs from 'node:fs';

const apiKey = process.env.OPENAI_API_KEY;
if (!apiKey) {
  console.error('Missing OPENAI_API_KEY secret in GitHub repository settings.');
  process.exit(1);
}

const today = new Date().toISOString().slice(0, 10);

const prompt = `Search the web for the latest trending short-video motion typography, kinetic caption styles, and video packaging design trends on HyperFrames, Instagram Reels, and TikTok as of ${today}.
Return ONLY a valid JSON object (no markdown fences, no commentary) matching this exact schema:
{
  "lastUpdated": "${today}",
  "sources": ["HyperFrames", "Instagram Reels", "TikTok"],
  "presets": [
    {
      "id": "trend-short-slug",
      "name": "简短中文风格名称（不超过14字）",
      "source": "Instagram Reels | TikTok | HyperFrames",
      "hint": "简短中文视觉与动效特点说明",
      "surfaceMode": "none | glass | solid | outline",
      "textPrimary": "#FFFFFF",
      "textSecondary": "#E2E8F0",
      "accentPrimary": "#FACC15",
      "bgHighlight": "#FACC15",
      "textOnHighlight": "#090D16",
      "strokeColor": "#090D16",
      "strokeWidth": 4,
      "shadowMode": "hard | soft | none",
      "sourceDir": "right-to-left | left-to-right | bottom-to-top | scale-pop | mask-wipe",
      "targetDir": "left-to-right | right-to-left | bottom-to-top | scale-pop | mask-wipe",
      "motionPreset": "pop | editorial | tech | clean"
    }
  ]
}
Include 3 to 4 distinct, high-craft presets covering HyperFrames, Instagram Reels, and TikTok.`;

async function run() {
  const res = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'gpt-4.1-mini',
      tools: [{ type: 'web_search_preview' }],
      input: prompt
    })
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`OpenAI API error (${res.status}): ${errText}`);
  }

  const data = await res.json();
  let text = data.output_text || '';
  if (!text && Array.isArray(data.output)) {
    for (const item of data.output) {
      if (item.type === 'message' && Array.isArray(item.content)) {
        for (const c of item.content) {
          if (c.text) text += c.text;
        }
      }
    }
  }

  const cleaned = text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  const parsed = JSON.parse(cleaned);
  if (!parsed || !Array.isArray(parsed.presets) || parsed.presets.length === 0) {
    throw new Error('Invalid trends JSON structure returned.');
  }
  parsed.lastUpdated = today;
  fs.writeFileSync('trends.json', JSON.stringify(parsed, null, 2) + '\n', 'utf8');
  console.log(`Successfully updated trends.json with ${parsed.presets.length} presets (${today}).`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
