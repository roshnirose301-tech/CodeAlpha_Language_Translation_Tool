import json
import logging
import os
import re
import uuid

from fastapi import APIRouter, HTTPException
from emergentintegrations.llm.chat import LlmChat, UserMessage

from lib.languages import LANGUAGES
from models.translate import TranslateRequest, TranslateResponse

router = APIRouter()
logger = logging.getLogger(__name__)

PROVIDER = "openai"
MODEL = "gpt-5.4"

SYSTEM_PROMPT = (
    "You are a professional translation engine. Translate the user's text faithfully and naturally, "
    "preserving meaning, tone, formatting and line breaks. Translate EVERY word completely into the target language — never leave source-language words untranslated (except proper nouns). Do not add explanations. "
    "Respond ONLY with a JSON object: "
    '{"detected_language": "<ISO 639-1 code of the source text>", "translation": "<translated text>"}'
)


def _parse(raw: str) -> dict:
    match = re.search(r"{.*}", raw, re.DOTALL)
    if not match:
        raise ValueError("no JSON object in model output")

    data = json.loads(match.group(0))

    if not isinstance(data.get("translation"), str):
        raise ValueError("missing translation field")

    return data


@router.post("/translate", response_model=TranslateResponse)
async def translate(req: TranslateRequest):
    text = req.text.strip()

    if not text:
        raise HTTPException(
            status_code=400,
            detail="Please enter some text to translate.",
        )

    if req.target_lang not in LANGUAGES:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported target language: {req.target_lang}",
        )

    if req.source_lang != "auto" and req.source_lang not in LANGUAGES:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported source language: {req.source_lang}",
        )

    target_name = LANGUAGES[req.target_lang]

    source_hint = (
        "Detect the source language automatically."
        if req.source_lang == "auto"
        else f"The source language is {LANGUAGES[req.source_lang]}."
    )

    prompt = (
        f"{source_hint} Translate the following text into {target_name}.\n\n"
        f"TEXT:\n{text}"
    )

    try:
        chat = LlmChat(
            api_key=os.environ["EMERGENT_LLM_KEY"],
            session_id=f"translate-{uuid.uuid4()}",
            system_message=SYSTEM_PROMPT,
        ).with_model(PROVIDER, MODEL)

        raw = await chat.send_message(UserMessage(text=prompt))
        data = _parse(raw)

    except Exception as exc:
        logger.exception("translation failed: %s", exc)
        raise HTTPException(
            status_code=502,
            detail="Translation service is unavailable. Please try again.",
        )

    detected = data.get("detected_language")
    detected = (
        detected.lower()[:2]
        if isinstance(detected, str) and detected
        else None
    )

    return TranslateResponse(
        translated_text=data["translation"].strip(),
        source_lang=req.source_lang,
        target_lang=req.target_lang,
        detected_language=(
            detected if req.source_lang == "auto" else req.source_lang
        ),
        provider=f"{PROVIDER}/{MODEL}",
    )
