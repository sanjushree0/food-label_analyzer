import json
import os
import logging

from dotenv import load_dotenv
from google import genai
from google.genai import types

load_dotenv()

logger = logging.getLogger(__name__)


class GeminiService:

    def __init__(self):
        api_key = os.getenv("GEMINI_API_KEY")

        self.client = None
        if not api_key:
            logger.warning("GEMINI_API_KEY not set in environment or .env file.")
        else:
            self.model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
            self.client = genai.Client(
                api_key=api_key,
                http_options=types.HttpOptions(timeout=120000),
            )
            logger.info("GeminiService initialized with primary model=%s", self.model)

    def extract(self, image_bytes: bytes):
        if not self.client:
            raise ValueError("GEMINI_API_KEY is not set.")

        if not image_bytes:
            raise ValueError("Image bytes are empty.")

        prompt = """
You are an expert AI system for reading food nutrition labels.

Analyze the uploaded food label image carefully.

Return ONLY valid JSON.

Do NOT return markdown formatting like ```json.
Do NOT return explanations.
Do NOT invent values.

If a value is not visible, return null.

Determine whether the nutrition values shown on the label are:
- per_serving
- per_100g
- per_100ml
- per_container

Return the correct value in serving.type.

Use EXACTLY the following schema:

{
  "product_name": null,
  "brand": null,

  "serving": {
    "size": null,
    "unit": null,
    "type": null
  },

  "nutrition": {
    "energy_kcal": null,
    "energy_from_fat_kcal": null,
    "total_fat_g": null,
    "saturated_fatty_acids_g": null,
    "monounsaturated_fatty_acids_g": null,
    "polyunsaturated_fatty_acids_g": null,
    "trans_fatty_acids_g": null,
    "cholesterol_mg": null,
    "total_carbohydrates_g": null,
    "sugar_sucrose_g": null,
    "added_sugars_g": null,
    "dietary_fibre_g": null,
    "protein_g": null,
    "sodium_g": null
  },

  "vitamins": {},
  "minerals": {},
  "ingredients": [],
  "allergens": []
}

Rules:
- Read the ENTIRE image. Extract product_name and brand whenever visible on the package.
- Extract every visible ingredient in the exact order shown.
- Extract every allergen statement.
- Use numbers only for numeric values (never include units in numeric fields).
- Return ONLY valid JSON.
"""

        models_to_try = [
            getattr(self, "model", "gemini-2.5-flash"),
            "gemini-2.5-flash",
            "gemini-3.5-flash",
            "gemini-2.5-flash-lite",
            "gemini-flash-latest",
        ]
        # Deduplicate
        models_to_try = list(dict.fromkeys(models_to_try))

        last_error = None
        for model_name in models_to_try:
            try:
                logger.info("Sending image to Gemini using model=%s (%d bytes)...", model_name, len(image_bytes))
                response = self.client.models.generate_content(
                    model=model_name,
                    contents=[
                        prompt,
                        types.Part.from_bytes(
                            data=image_bytes,
                            mime_type="image/jpeg",
                        ),
                    ],
                    config=types.GenerateContentConfig(
                        response_mime_type="application/json",
                        temperature=0,
                    ),
                )

                if not response or not response.text:
                    continue

                text = response.text.strip()
                if text.startswith("```json"):
                    text = text.replace("```json", "").replace("```", "").strip()
                elif text.startswith("```"):
                    text = text.replace("```", "").strip()

                parsed_data = json.loads(text)
                logger.info("Gemini Vision extraction successful using model=%s!", model_name)
                return parsed_data

            except Exception as err:
                logger.warning("Gemini model %s extraction attempt failed: %s", model_name, err)
                last_error = err

        raise last_error or RuntimeError("Gemini Vision extraction failed across all model options.")

