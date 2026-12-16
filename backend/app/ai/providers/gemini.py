"""Another provider only needs generate() and embed()."""
from fastapi import HTTPException
from google import genai
from google.genai import errors, types
from app.core.config import settings


class Gemini:
    def _call(self, fn):
        if not settings.gemini_api_key:
            raise HTTPException(503, "Gemini key is not set")
        try:
            options = types.HttpOptions(api_version="v1beta", timeout=60000)
            client = genai.Client(api_key=settings.gemini_api_key, http_options=options)
            return fn(client.models)
        except errors.APIError as e:
            raise HTTPException(429 if e.code == 429 else 502, f"Gemini error: {e.message}")
        except Exception:
            raise HTTPException(502, "Could not reach Gemini")

    def generate(self, system: str, turns: list[tuple[str, str]]) -> str:
        contents = [{"role": r, "parts": [{"text": t}]} for r, t in turns]
        return self._call(lambda m: m.generate_content(
            model=settings.gemini_model, contents=contents,
            config=types.GenerateContentConfig(system_instruction=system)).text) or "I have no answer for that."

    def embed(self, texts: list[str]) -> list[list[float]]:
        out = []
        for i in range(0, len(texts), 100):
            r = self._call(lambda m: m.embed_content(model=settings.gemini_embed_model, contents=texts[i:i + 100]))
            out += [e.values for e in r.embeddings]
        return out


provider = Gemini()