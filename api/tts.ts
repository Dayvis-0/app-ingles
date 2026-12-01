import type { IncomingMessage, ServerResponse } from "node:http";

const MAX_TEXT_LENGTH = 200;
const TTS_TIMEOUT_MS = 8_000;

async function fetchGoogleTts(text: string): Promise<ArrayBuffer | null> {
  const url = `https://translate.google.com/translate_tts?ie=UTF-8&tl=en&client=tw-ob&q=${encodeURIComponent(text)}`;
  const response = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      Referer: "https://translate.google.com/",
    },
    signal: AbortSignal.timeout(TTS_TIMEOUT_MS),
  });
  if (!response.ok) return null;
  return response.arrayBuffer();
}

async function fetchGoogleBackupTts(text: string): Promise<ArrayBuffer | null> {
  const url = `https://translate.googleapis.com/translate_tts?ie=UTF-8&tl=en&client=gtx&q=${encodeURIComponent(text)}`;
  const response = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      Referer: "https://translate.google.com/",
    },
    signal: AbortSignal.timeout(TTS_TIMEOUT_MS),
  });
  if (!response.ok) return null;
  return response.arrayBuffer();
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== "GET") {
    res.writeHead(405, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Method not allowed" }));
    return;
  }

  const url = new URL(req.url!, `http://${req.headers.host}`);
  const text = (url.searchParams.get("text") ?? "").trim();

  if (!text) {
    res.writeHead(400, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "El parámetro text es obligatorio." }));
    return;
  }

  if (text.length > MAX_TEXT_LENGTH) {
    res.writeHead(400, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        error: `El texto no puede superar los ${MAX_TEXT_LENGTH} caracteres.`,
      }),
    );
    return;
  }

  for (const load of [fetchGoogleTts, fetchGoogleBackupTts]) {
    try {
      const audio = await load(text);
      if (!audio || audio.byteLength === 0) continue;
      res.writeHead(200, {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "public, max-age=86400",
        "Content-Length": audio.byteLength.toString(),
      });
      res.end(Buffer.from(audio));
      return;
    } catch (error) {
      console.error("[tts] provider failed:", error);
    }
  }

  res.writeHead(503, { "Content-Type": "application/json" });
  res.end(
    JSON.stringify({
      error:
        "El servicio de voz no está disponible. Se usará la voz del navegador.",
    }),
  );
}
