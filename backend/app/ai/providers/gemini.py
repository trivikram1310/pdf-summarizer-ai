
"""Gemini provider with automatic retry handling."""

from fastapi import HTTPException
from google import genai
from google.genai import errors, types

from app.core.config import settings


class Gemini:

    def _call(self, fn):
        if not settings.gemini_api_key:
            raise HTTPException(
                status_code=503,
                detail="Gemini API key is not configured."
            )

        try:
            retry_options = types.HttpRetryOptions(
                attempts=3,
                initial_delay=1.0,
                max_delay=4.0,
                exp_base=2.0,
                jitter=1.0,
                http_status_codes=[
                    408, 429, 500, 502, 503, 504, 529
                ]
            )

            options = types.HttpOptions(
                api_version="v1beta",
                timeout=60000,
                retry_options=retry_options
            )

            client = genai.Client(
                api_key=settings.gemini_api_key,
                http_options=options
            )

            return fn(client.models)

        except errors.APIError as e:
            code = e.code

            if code == 429:
                raise HTTPException(
                    status_code=429,
                    detail="Gemini rate limit reached. Please try again shortly."
                )

            if code in (408, 500, 502, 503, 504, 529):
                raise HTTPException(
                    status_code=503,
                    detail="Gemini is temporarily busy. Please try again shortly."
                )

            raise HTTPException(
                status_code=502,
                detail=f"Gemini API error: {e.message}"
            )

        except HTTPException:
            raise

        except Exception:
            raise HTTPException(
                status_code=502,
                detail="Could not connect to Gemini. Please try again."
            )

    def generate(
        self,
        system: str,
        turns: list[tuple[str, str]]
    ) -> str:

        contents = [
            {
                "role": role,
                "parts": [{"text": text}]
            }
            for role, text in turns
        ]

        return self._call(
            lambda models: (
                models.generate_content(
                    model=settings.gemini_model,
                    contents=contents,
                    config=types.GenerateContentConfig(
                        system_instruction=system
                    )
                ).text
            )
        ) or "I have no answer for that."

    def embed(self, texts: list[str]) -> list[list[float]]:
        output = []

        for i in range(0, len(texts), 100):
            response = self._call(
                lambda models: models.embed_content(
                    model=settings.gemini_embed_model,
                    contents=texts[i:i + 100]
                )
            )

            output.extend(
                embedding.values
                for embedding in response.embeddings
            )

        return output


provider = Gemini()
