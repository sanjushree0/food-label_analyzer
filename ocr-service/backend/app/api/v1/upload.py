"""Image upload and health-scoring pipeline endpoint (v1).

Flow:
    1. Validate the uploaded image (type, size, decodability).
    2. Send it to Gemini Vision, which reads the label directly and
       returns structured nutrition/ingredient data. This is currently
       the sole label-reading engine - PaddleOCR is retired from this
       endpoint for now (the code still lives under app/services for a
       future re-introduction, it is simply not called here).
    3. Convert Gemini's JSON into the internal parsed_label shape.
    4. Score it with the deterministic NutritionEngine and the trained
       Random Forest model (NutritionPipeline / MLPredictor).
    5. Return OCR text, parsed label, ML features, analysis and
       prediction to the client.

If Gemini cannot read the label (bad photo, no API key, quota, etc.)
the endpoint now returns a clear error instead of silently fabricating
plausible-looking nutrition data - a scan should never show a score
that doesn't come from the image the user actually uploaded.
"""

import time

from fastapi import APIRouter, Depends, File, UploadFile

from app.api.deps import get_json_formatter, get_nutrition_pipeline
from app.core.config import settings
from app.core.exceptions import FileTooLargeError, OCRProcessingError, ValidationAppError
from app.core.logger import get_logger
from app.models.response import APIResponse, ErrorResponse, UploadData
from app.services.gemini_adapter import GeminiAdapter
from app.services.gemini_service import GeminiService
from app.services.json_formatter import JSONFormatter
from app.services.nutrition_pipeline import NutritionPipeline
from app.utils.image_utils import (
    delete_file,
    generate_unique_filename,
    is_allowed_extension,
    is_allowed_mime_type,
    is_allowed_size,
    is_decodable_image,
    save_bytes_to_temp,
)
from app.utils.output_utils import save_image_copy, save_json

logger = get_logger(__name__)

router = APIRouter(tags=["OCR"])


@router.post(
    "/upload",
    response_model=APIResponse[UploadData],
    responses={
        400: {"model": ErrorResponse, "description": "Invalid file"},
        413: {"model": ErrorResponse, "description": "File too large"},
        422: {"model": ErrorResponse, "description": "Missing image"},
        500: {"model": ErrorResponse, "description": "Label reading failed"},
    },
)
async def upload_image(
    file: UploadFile = File(...),
    formatter: JSONFormatter = Depends(get_json_formatter),
    pipeline: NutritionPipeline = Depends(get_nutrition_pipeline),
) -> APIResponse[UploadData]:

    started = time.perf_counter()

    if not file.filename:
        raise ValidationAppError("No image file provided.")

    if not is_allowed_extension(file.filename):
        raise ValidationAppError(
            "Invalid file type. Allowed extensions: "
            f"{', '.join(sorted(settings.allowed_extensions))}."
        )

    if not is_allowed_mime_type(file.content_type):
        raise ValidationAppError(
            "Invalid MIME type. Allowed types: "
            f"{', '.join(sorted(settings.allowed_mime_types))}."
        )

    content = await file.read()

    if len(content) == 0:
        raise ValidationAppError("Uploaded file is empty.")

    if not is_allowed_size(len(content)):
        raise FileTooLargeError(
            "File too large. Maximum allowed size is "
            f"{settings.MAX_FILE_SIZE // (1024 * 1024)} MB."
        )

    if not is_decodable_image(content):
        raise ValidationAppError("Uploaded file is not a valid image.")

    save_image_copy(content, file.filename)

    unique_filename = generate_unique_filename(file.filename)
    saved_path = save_bytes_to_temp(content, unique_filename)

    logger.info("Image uploaded: %s -> %s", file.filename, unique_filename)

    try:
        # -------------------------------------------------------------
        # Gemini Vision: sole label-reading engine.
        # -------------------------------------------------------------
        try:
            gemini = GeminiService()
            gemini_json = gemini.extract(content)
        except Exception as gemini_err:
            logger.error("Gemini Vision extraction failed: %s", gemini_err)
            raise OCRProcessingError(
                "Could not read this label with Gemini Vision "
                f"({gemini_err}). Check that GEMINI_API_KEY is set in "
                "ocr-service/backend/.env and try again."
            ) from gemini_err

        has_usable_data = isinstance(gemini_json, dict) and (
            gemini_json.get("nutrition") or gemini_json.get("ingredients")
        )

        if not has_usable_data:
            raise OCRProcessingError(
                "Gemini could not find a nutrition table or ingredient "
                "list in this image. Try a clearer, well-lit photo of "
                "the back of the package."
            )

        adapter = GeminiAdapter()
        parsed_label = adapter.convert(gemini_json)
        pipeline_result = pipeline.process_parsed_label(parsed_label)

    finally:
        delete_file(saved_path)

    elapsed = time.perf_counter() - started

    logger.info("Upload pipeline finished in %.2fs.", elapsed)

    # No PaddleOCR text in this flow; surface the extracted ingredient
    # list in the ocr text fields so the client still has something
    # readable to show under "scanned text".
    ingredient_text = ", ".join(pipeline_result["parsed_label"].get("ingredients") or [])

    response_data = formatter.format(
        processing_time_seconds=elapsed,
        lines=[],
        raw_text=ingredient_text,
        clean_text=ingredient_text,
        parsed_label=pipeline_result["parsed_label"],
        ml_features=pipeline_result["ml_features"],
        analysis=pipeline_result.get("analysis"),
        prediction=pipeline_result["prediction"],
    )

    save_json(response_data.model_dump(), file.filename)

    return APIResponse(
        message="Image processed successfully.",
        data=response_data,
    )


@router.post("/gemini-test")
async def gemini_test(file: UploadFile = File(...)):
    """Diagnostic endpoint: verify Gemini Vision extraction in isolation."""
    image_bytes = await file.read()
    service = GeminiService()
    return service.extract(image_bytes)
