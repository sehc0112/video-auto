#!/usr/bin/env python3
"""
Genera la narración en español usando Edge TTS (boundary='WordBoundary'),
mide la duración real del archivo MP3 con mutagen y produce:
  - public/voice.mp3
  - src/generated/timings.json

De este modo Remotion sincroniza escenas, subtítulos palabra por palabra
y la duración total de la composición con el audio real.
"""

from __future__ import annotations

import asyncio
import json
import math
import os
import re
import unicodedata
from pathlib import Path
from typing import Any

import edge_tts
from mutagen.mp3 import MP3

ROOT = Path(__file__).resolve().parent.parent
SCRIPT_PATH = ROOT / "scripts" / "script.json"
AUDIO_OUT = ROOT / "public" / "voice.mp3"
TIMINGS_OUT = ROOT / "src" / "generated" / "timings.json"

TICKS_PER_MS = 10_000  # Edge TTS offsets & durations are in 100-ns units


def normalize_token(text: str) -> str:
    """Quita signos de puntuación y tildes para emparejar palabras clave."""
    nfkd = unicodedata.normalize("NFKD", text.lower())
    without_accents = "".join(c for c in nfkd if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9ñ]", "", without_accents)


def tokenize_display_words(text: str) -> list[str]:
    """Divide la narración en palabras conservando su puntuación para subtítulos."""
    return [w for w in text.strip().split() if w]


def build_subtitle_chunks(words: list[dict[str, Any]], max_words: int = 4) -> list[dict[str, Any]]:
    """Agrupa palabras en bloques equilibrados (2-4 palabras) respetando pausas y puntuación."""
    clauses: list[list[dict[str, Any]]] = []
    current: list[dict[str, Any]] = []

    for i, word in enumerate(words):
        current.append(word)
        text = word["text"]
        ends_clause = text.endswith((".", ",", ";", ":", "!", "?"))
        scene_changes = i + 1 < len(words) and words[i + 1]["sceneId"] != word["sceneId"]
        is_long_pause = (
            i + 1 < len(words) and (words[i + 1]["startMs"] - word["endMs"]) > 380
        )

        if scene_changes or ends_clause or is_long_pause:
            clauses.append(current)
            current = []

    if current:
        clauses.append(current)

    chunks: list[dict[str, Any]] = []
    for clause in clauses:
        n = len(clause)
        if n <= max_words:
            groups = [clause]
        else:
            num_groups = math.ceil(n / max_words)
            base_size, remainder = divmod(n, num_groups)
            groups = []
            idx = 0
            for g in range(num_groups):
                size = base_size + (1 if g < remainder else 0)
                groups.append(clause[idx : idx + size])
                idx += size

        for group in groups:
            chunks.append(
                {
                    "sceneId": group[0]["sceneId"],
                    "startMs": group[0]["startMs"],
                    "endMs": group[-1]["endMs"],
                    "words": group,
                }
            )

    return chunks


async def synthesize(
    full_text: str, voice: str, rate: str, pitch: str, output_path: Path
) -> list[dict[str, Any]]:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    word_events: list[dict[str, Any]] = []

    communicate = edge_tts.Communicate(
        full_text,
        voice=voice,
        rate=rate,
        pitch=pitch,
        boundary="WordBoundary",
    )

    with open(output_path, "wb") as audio_file:
        async for chunk in communicate.stream():
            chunk_type = chunk.get("type")
            if chunk_type == "audio":
                audio_file.write(chunk["data"])
            elif chunk_type == "WordBoundary":
                offset_ms = round(chunk["offset"] / TICKS_PER_MS, 2)
                duration_ms = round(chunk["duration"] / TICKS_PER_MS, 2)
                word_events.append(
                    {
                        "text": chunk["text"],
                        "startMs": offset_ms,
                        "endMs": round(offset_ms + duration_ms, 2),
                    }
                )

    return word_events


def align_words_to_scenes(
    scenes_cfg: list[dict[str, Any]],
    word_events: list[dict[str, Any]],
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """
    Empareja los tokens originales (con tildes y puntuación) con los eventos
    WordBoundary exactos devueltos por Edge TTS.
    """
    display_tokens: list[dict[str, Any]] = []
    for scene in scenes_cfg:
        kw_set = {normalize_token(k) for k in scene.get("keywords", [])}
        for tok in tokenize_display_words(scene["narration"]):
            norm = normalize_token(tok)
            display_tokens.append(
                {
                    "text": tok,
                    "norm": norm,
                    "sceneId": scene["id"],
                    "isKeyword": norm in kw_set,
                }
            )

    aligned_words: list[dict[str, Any]] = []
    ev_idx = 0
    total_events = len(word_events)

    for tok_idx, tok in enumerate(display_tokens):
        matched_event: dict[str, Any] | None = None

        # Buscar coincidencia exacta cerca del puntero actual
        lookahead = min(ev_idx + 4, total_events)
        for j in range(ev_idx, lookahead):
            if normalize_token(word_events[j]["text"]) == tok["norm"]:
                matched_event = word_events[j]
                ev_idx = j + 1
                break

        # Fallback por posición si Edge TTS fragmenta una palabra diferente
        if matched_event is None:
            if ev_idx < total_events:
                matched_event = word_events[ev_idx]
                ev_idx += 1
            elif aligned_words:
                prev_end = aligned_words[-1]["endMs"]
                matched_event = {"startMs": prev_end, "endMs": prev_end + 180}
            else:
                matched_event = {"startMs": 0, "endMs": 180}

        aligned_words.append(
            {
                "index": tok_idx,
                "text": tok["text"],
                "sceneId": tok["sceneId"],
                "isKeyword": tok["isKeyword"],
                "startMs": matched_event["startMs"],
                "endMs": matched_event["endMs"],
            }
        )

    return aligned_words, display_tokens


async def main() -> None:
    config = json.loads(SCRIPT_PATH.read_text(encoding="utf-8"))
    voice = os.environ.get("TTS_VOICE", config["voice"])
    rate = os.environ.get("TTS_RATE", config.get("rate", "+0%"))
    pitch = os.environ.get("TTS_PITCH", config.get("pitch", "+0Hz"))
    fps = int(config.get("fps", 30))
    outro_seconds = float(config.get("outroSeconds", 1.4))
    scenes_cfg: list[dict[str, Any]] = config["scenes"]

    # Separamos párrafos con salto de línea para pausas naturales entre escenas
    full_text = "\n\n".join(scene["narration"].strip() for scene in scenes_cfg)

    print(f"Generando audio con Edge TTS (voz={voice}, rate={rate}, pitch={pitch})...")
    word_events = await synthesize(full_text, voice, rate, pitch, AUDIO_OUT)

    if not AUDIO_OUT.exists() or AUDIO_OUT.stat().st_size == 0:
        raise RuntimeError("No se generó el archivo de audio public/voice.mp3")

    if not word_events:
        raise RuntimeError("Edge TTS no devolvió eventos WordBoundary.")

    audio_info = MP3(str(AUDIO_OUT)).info
    audio_duration_sec = round(float(audio_info.length), 3)
    total_duration_sec = round(audio_duration_sec + outro_seconds, 3)
    duration_in_frames = math.ceil(total_duration_sec * fps)

    aligned_words, _ = align_words_to_scenes(scenes_cfg, word_events)

    # Calcular límites exactos de cada escena a partir de sus palabras habladas
    scenes_out: list[dict[str, Any]] = []
    for i, scene in enumerate(scenes_cfg):
        scene_words = [w for w in aligned_words if w["sceneId"] == scene["id"]]
        if not scene_words:
            raise RuntimeError(f"La escena '{scene['id']}' no tiene palabras alineadas.")

        start_ms = 0.0 if i == 0 else scene_words[0]["startMs"]
        if i + 1 < len(scenes_cfg):
            next_words = [w for w in aligned_words if w["sceneId"] == scenes_cfg[i + 1]["id"]]
            end_ms = next_words[0]["startMs"] if next_words else scene_words[-1]["endMs"]
        else:
            end_ms = round(total_duration_sec * 1000, 2)

        start_frame = 0 if i == 0 else round((start_ms / 1000.0) * fps)
        end_frame = duration_in_frames if i + 1 == len(scenes_cfg) else round((end_ms / 1000.0) * fps)

        scenes_out.append(
            {
                "id": scene["id"],
                "icon": scene["icon"],
                "headlineTop": scene["headlineTop"],
                "headlineAccent": scene["headlineAccent"],
                "headlineBottom": scene["headlineBottom"],
                "startMs": round(start_ms, 2),
                "endMs": round(end_ms, 2),
                "startFrame": start_frame,
                "endFrame": end_frame,
            }
        )

    subtitle_chunks = build_subtitle_chunks(aligned_words, max_words=4)

    payload = {
        "voice": voice,
        "rate": rate,
        "pitch": pitch,
        "audioFile": "voice.mp3",
        "audioDurationSec": audio_duration_sec,
        "outroSeconds": outro_seconds,
        "totalDurationSec": total_duration_sec,
        "fps": fps,
        "durationInFrames": duration_in_frames,
        "scenes": scenes_out,
        "subtitleChunks": subtitle_chunks,
        "words": aligned_words,
    }

    TIMINGS_OUT.parent.mkdir(parents=True, exist_ok=True)
    TIMINGS_OUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    print(f"Audio guardado: {AUDIO_OUT} ({audio_duration_sec:.2f}s)")
    print(f"Duración total con cierre: {total_duration_sec:.2f}s ({duration_in_frames} frames a {fps} fps)")
    print(f"Escenas: {len(scenes_out)} | Palabras sincronizadas: {len(aligned_words)} | Bloques de subtítulos: {len(subtitle_chunks)}")
    print(f"Timings guardados: {TIMINGS_OUT}")


if __name__ == "__main__":
    asyncio.run(main())
