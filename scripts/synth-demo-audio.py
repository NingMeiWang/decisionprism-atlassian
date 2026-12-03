"""Synthesize studio English voiceover (edge-tts) + warm ambient score + timing.json."""

from __future__ import annotations

import asyncio
import json
import math
import subprocess
import wave
from pathlib import Path

import edge_tts
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
WORK = ROOT / "docs" / "media" / "video_work"
WORK.mkdir(parents=True, exist_ok=True)

FFMPEG = r"C:\Users\Han\Desktop\大模型搞钱搞比赛项目\06_纯代码视频工坊_VideoStudio\hyperframes-zhiprism\bin\ffmpeg.exe"
FFPROBE = r"C:\Users\Han\Desktop\大模型搞钱搞比赛项目\06_纯代码视频工坊_VideoStudio\hyperframes-zhiprism\bin\ffprobe.exe"

VOICE = "en-US-AndrewNeural"

SCENES = [
    {
        "id": "scene1_hook",
        "title": "DecisionPrism for Atlassian",
        "text": (
            "Every engineering team has a forty-comment Jira debate that goes in circles, "
            "and generic AI summaries only say both sides have valid points. "
            "Meet DecisionPrism for Atlassian: a one hundred percent Forge-native investigator "
            "powered by Teamwork Graph, Rovo, Atlassian MCP, and Atlassian-hosted Forge LLM "
            "with zero external data egress."
        ),
        "pad_after": 0.9,
    },
    {
        "id": "scene2_roles",
        "title": "Step 01 — Role Perspective",
        "text": (
            "Real decisions depend on which seat you sit in. "
            "In Step One, switch cleanly between Staff Engineer, Product Manager, or VP Engineering. "
            "DecisionPrism immediately re-weights which premise trap carries the highest risk for your role "
            "and tailors your action checklist."
        ),
        "pad_after": 0.8,
    },
    {
        "id": "scene3_premises",
        "title": "Step 02 — X-Ray Premises & Spec Drift",
        "text": (
            "In Step Two, we strip away polite framing. "
            "Above the fold are surface claims; underneath the X-ray hatch are the unspoken premises, "
            "like optimizing a six-month deploy calendar versus a seven-week Q1 launch. "
            "Even better, Teamwork Graph caught that Confluence RFC-089 is one hundred fourteen days old "
            "and still assigns Kafka on-call to an SRE pod dissolved in October. "
            "Every single claim traces right back to the linked ticket, RFC, or pull request."
        ),
        "pad_after": 0.9,
    },
    {
        "id": "scene4_verdict",
        "title": "Step 03 — Final Verdict & Fact Ledger",
        "text": (
            "Step Three delivers one decisive bottom-line verdict, never fence-sitting, "
            "paired with a strict split between verified ground truth and unverified blind spots with five-minute checks. "
            "Toggle into Optical Darkroom mode, publish a crisp Architecture Decision Record directly back to Jira, "
            "or export a zero-CDN offline HTML brief for executive review."
        ),
        "pad_after": 0.9,
    },
    {
        "id": "scene5_live_custom",
        "title": "Live Context Dissection",
        "text": (
            "Teams can also paste any active Jira debate, linked Confluence RFC, and pull request pushback "
            "to run live premise dissection on demand—automatically flagging stale spec drift past sixty days "
            "and producing a ready-to-share verdict dossier in seconds."
        ),
        "pad_after": 0.8,
    },
    {
        "id": "scene6_architecture",
        "title": "One Forge App · Five Integrations",
        "text": (
            "The exact same engine powers our DecisionPrism Rovo Agent "
            "and our Atlassian MCP server with an open-source skill file for third-party coding agents. "
            "Zero external API keys, certified eligible for Runs on Atlassian, "
            "and built to help teams stop debating in circles and ship with confidence."
        ),
        "pad_after": 1.6,
    },
]


def probe_duration(path: Path) -> float:
    out = subprocess.check_output(
        [
            FFPROBE,
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        text=True,
    ).strip()
    return float(out)


def fmt_srt_time(sec: float) -> str:
    ms = int(round(sec * 1000))
    h, rem = divmod(ms, 3600000)
    m, rem = divmod(rem, 60000)
    s, ms = divmod(rem, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def synthesize_ambient_bgm(duration_sec: float, sr: int = 44100) -> Path:
    """Generate a subtle, warm continuous ambient chord bed (ducked cleanly for narration)."""
    n_samples = int(math.ceil(duration_sec * sr))
    t = np.arange(n_samples, dtype=np.float64) / sr

    # Warm editorial chord progression (Cmaj9 -> Am9 -> Fmaj7 -> G6), 8s per chord
    chords = [
        [130.81, 196.00, 246.94, 293.66],  # C3, G3, B3, D4
        [110.00, 164.81, 196.00, 246.94],  # A2, E3, G3, B3
        [87.31, 130.81, 164.81, 220.00],   # F2, C3, E3, A3
        [98.00, 146.83, 196.00, 246.94],   # G2, D3, G3, B3
    ]
    chord_len = 8.0
    left = np.zeros(n_samples, dtype=np.float64)
    right = np.zeros(n_samples, dtype=np.float64)

    n_chords = int(math.ceil(duration_sec / chord_len)) + 1
    fade_s = 1.2
    for idx in range(n_chords):
        start_s = idx * chord_len
        end_s = min(duration_sec, start_s + chord_len + fade_s)
        i0 = max(0, int(start_s * sr))
        i1 = min(n_samples, int(end_s * sr))
        if i1 <= i0:
            continue
        seg_t = t[i0:i1] - start_s
        seg_len = (i1 - i0) / sr
        env = np.ones_like(seg_t)
        fi = min(fade_s, seg_len * 0.4)
        fo = min(fade_s, seg_len * 0.4)
        in_mask = seg_t < fi
        out_mask = seg_t > (seg_len - fo)
        env[in_mask] = 0.5 * (1 - np.cos(np.pi * seg_t[in_mask] / fi))
        env[out_mask] = 0.5 * (1 - np.cos(np.pi * (seg_len - seg_t[out_mask]) / fo))

        freqs = chords[idx % len(chords)]
        sig_l = np.zeros_like(seg_t)
        sig_r = np.zeros_like(seg_t)
        for k, f in enumerate(freqs):
            detune = 0.22 * (k - 1.5)
            # Soft warm Rhodes-like harmonic blend
            w_l = np.sin(2 * np.pi * (f - detune) * seg_t) + 0.18 * np.sin(4 * np.pi * (f - detune) * seg_t)
            w_r = np.sin(2 * np.pi * (f + detune) * seg_t) + 0.18 * np.sin(4 * np.pi * (f + detune) * seg_t)
            amp = 0.26 if k == 0 else 0.17
            sig_l += amp * w_l
            sig_r += amp * w_r

        # Gentle 0.5Hz breathing LFO
        lfo = 0.85 + 0.15 * np.sin(2 * np.pi * 0.18 * seg_t)
        left[i0:i1] += sig_l * env * lfo
        right[i0:i1] += sig_r * env * lfo

    # Global gentle fade in & out
    g_in = int(1.5 * sr)
    g_out = int(2.5 * sr)
    if g_in < n_samples:
        ramp = np.linspace(0, 1, g_in)
        left[:g_in] *= ramp
        right[:g_in] *= ramp
    if g_out < n_samples:
        ramp = np.linspace(1, 0, g_out)
        left[-g_out:] *= ramp
        right[-g_out:] *= ramp

    peak = max(np.max(np.abs(left)), np.max(np.abs(right)), 1e-6)
    # Keep BGM subtle (-20 dB under speech)
    scale = 0.11 / peak
    stereo = np.stack([left * scale, right * scale], axis=1)
    pcm = np.clip(stereo * 32767.0, -32768, 32767).astype(np.int16)

    bgm_path = WORK / "bgm_ambient.wav"
    with wave.open(str(bgm_path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm.tobytes())
    return bgm_path


async def generate_all_tts() -> list[dict]:
    timing = []
    cursor = 0.6  # Brief 0.6s visual breath before narration starts
    srt_lines = []
    srt_idx = 1

    for scene in SCENES:
        mp3_path = WORK / f"{scene['id']}.mp3"
        if not mp3_path.exists() or mp3_path.stat().st_size < 1024:
            comm = edge_tts.Communicate(scene["text"], VOICE, rate="+4%")
            await comm.save(str(mp3_path))
        dur = probe_duration(mp3_path)

        start = cursor
        end = start + dur + scene["pad_after"]
        timing.append(
            {
                "id": scene["id"],
                "title": scene["title"],
                "audio_mp3": str(mp3_path),
                "speech_start": round(start, 3),
                "speech_duration": round(dur, 3),
                "scene_start": round(start - (0.6 if cursor == 0.6 else 0.0), 3),
                "scene_end": round(end, 3),
                "scene_duration": round(end - (start - (0.6 if cursor == 0.6 else 0.0)), 3),
            }
        )

        # Split sentence chunks for crisp lower-third subtitles
        sents = [s.strip() for s in scene["text"].replace("—", ", ").split(". ") if s.strip()]
        total_chars = sum(len(s) for s in sents) or 1
        sub_cursor = start
        for s in sents:
            s_clean = s if s.endswith(".") else s + "."
            s_dur = dur * (len(s) / total_chars)
            srt_lines.append(f"{srt_idx}\n{fmt_srt_time(sub_cursor)} --> {fmt_srt_time(sub_cursor + s_dur)}\n{s_clean}\n")
            sub_cursor += s_dur
            srt_idx += 1

        cursor = end

    (WORK / "captions.srt").write_text("\n".join(srt_lines), encoding="utf-8")
    return timing


def mix_final_audio(timing: list[dict], bgm_path: Path, total_duration: float) -> Path:
    """Decode each MP3 via FFmpeg to stereo float32 PCM, mix cleanly in NumPy, and encode AAC."""
    sr = 44100
    with wave.open(str(bgm_path), "rb") as wf:
        raw_bgm = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).reshape(-1, 2).astype(np.float32) / 32768.0
    n_total = max(len(raw_bgm), int(math.ceil(total_duration * sr)))
    mix = np.zeros((n_total, 2), dtype=np.float32)
    mix[: len(raw_bgm)] += raw_bgm

    for item in timing:
        raw_pcm = subprocess.check_output(
            [
                FFMPEG,
                "-v",
                "error",
                "-i",
                item["audio_mp3"],
                "-ar",
                str(sr),
                "-ac",
                "2",
                "-f",
                "s16le",
                "pipe:1",
            ]
        )
        speech = np.frombuffer(raw_pcm, dtype=np.int16).reshape(-1, 2).astype(np.float32) / 32768.0
        # Normalize speech loudness gently
        peak = float(np.max(np.abs(speech))) or 1.0
        speech = speech * (0.88 / peak)
        offset = int(round(item["speech_start"] * sr))
        end = min(n_total, offset + len(speech))
        if end > offset:
            mix[offset:end] += speech[: end - offset]

    mix = np.tanh(mix * 0.96)
    wav_master = WORK / "master_audio.wav"
    pcm16 = np.clip(mix * 32767.0, -32768, 32767).astype(np.int16)
    with wave.open(str(wav_master), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm16.tobytes())

    out_m4a = WORK / "master_audio.m4a"
    subprocess.run(
        [FFMPEG, "-y", "-v", "error", "-i", str(wav_master), "-c:a", "aac", "-b:a", "192k", str(out_m4a)],
        check=True,
    )
    return out_m4a


def main() -> None:
    timing = asyncio.run(generate_all_tts())
    total_dur = timing[-1]["scene_end"]
    print(f"Generated {len(timing)} neural English voiceover scenes. Total duration: {total_dur:.2f}s")
    bgm = synthesize_ambient_bgm(total_dur)
    master = mix_final_audio(timing, bgm, total_dur)
    meta = {"total_duration": round(total_dur, 3), "master_audio": str(master), "scenes": timing}
    (WORK / "timing.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
    for s in timing:
        print(f"  {s['id']:<20} {s['scene_start']:6.2f}s -> {s['scene_end']:6.2f}s ({s['scene_duration']:5.2f}s)")


if __name__ == "__main__":
    main()
