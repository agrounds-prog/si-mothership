"""Render an original synthetic scenario from a local disposable test server."""
import argparse
import array
import base64
import io
import json
import math
from pathlib import Path
import struct
import subprocess
import urllib.request
import wave
import zlib

BASE = "http://127.0.0.1:8878"

def request(path, payload=None):
    body = json.dumps(payload).encode() if payload is not None else None
    headers = {"User-Agent": "ScenarioBuilder-Release-QA/1.0", "Cache-Control": "no-cache"}
    if body is not None:
        headers["Content-Type"] = "application/json"
    with urllib.request.urlopen(urllib.request.Request(BASE + path, data=body, headers=headers), timeout=90) as response:
        return response.headers.get_content_type(), response.read()

def png():
    # Synthetic 16:9 stage: two simple contrasting printed bubble regions.
    width, height = 640, 360
    def chunk(name, value):
        return struct.pack(">I", len(value)) + name + value + struct.pack(">I", zlib.crc32(name + value) & 0xffffffff)
    lines = []
    for y in range(height):
        line = bytearray([0])
        for x in range(width):
            first = 64 <= x < 256 and 54 <= y < 144
            second = 352 <= x < 576 and 198 <= y < 306
            line.extend((232, 238, 253) if first or second else (25, 68, 109) if x < 320 else (75, 29, 102))
        lines.append(bytes(line))
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", width,height,8,2,0,0,0)) + chunk(b"IDAT", zlib.compress(b"".join(lines))) + chunk(b"IEND", b"")

def wav(freq):
    data = io.BytesIO()
    with wave.open(data, "wb") as out:
        out.setnchannels(1)
        out.setsampwidth(2)
        out.setframerate(16000)
        out.writeframes(b"".join(struct.pack("<h", int(6000*math.sin(2*math.pi*freq*i/16000))) for i in range(48000)))
    return data.getvalue()

def uri(mime, content):
    return "data:" + mime + ";base64," + base64.b64encode(content).decode()

def frame(path, seconds):
    return subprocess.check_output(["ffmpeg","-hide_banner","-loglevel","error","-ss",str(seconds),"-i",str(path),"-frames:v","1","-f","rawvideo","-pix_fmt","rgb24","-"])

def yellow_in_box(rgb, x, y, w, h):
    total=0
    for yy in range(max(0,y-10),min(720,y+h+10)):
        for xx in range(max(0,x-10),min(1280,x+w+10)):
            if not (abs(xx-x)<12 or abs(xx-(x+w))<12 or abs(yy-y)<12 or abs(yy-(y+h))<12):
                continue
            i=(yy*1280+xx)*3
            r,g,b=rgb[i:i+3]
            if r>150 and g>150 and b<125:
                total+=1
    return total

project={
    "title":"Synthetic release QA",
    "image":uri("image/png",png()),
    "gapSeconds":0.25,
    "bubbles":[
        {"id":"qa-a","label":"QA A","prompt":"Synthetic A","x":0.10,"y":0.15,"w":0.30,"h":0.25,"audio":uri("audio/wav",wav(440))},
        {"id":"qa-b","label":"QA B","prompt":"Synthetic B","x":0.55,"y":0.55,"w":0.35,"h":0.30,"audio":uri("audio/wav",wav(660))},
    ]
}


def yellow_bounds(rgb):
    assert len(rgb) == 1280 * 720 * 3, "Decoded frame must be 1280x720 RGB"
    xs, ys = [], []
    for i in range(0, len(rgb), 3):
        r, g, b = rgb[i:i+3]
        if r > 150 and g > 150 and b < 125:
            x, y = (i // 3) % 1280, (i // 3) // 1280
            xs.append(x)
            ys.append(y)
    if not xs:
        return None, 0
    return (min(xs), min(ys), max(xs), max(ys)), len(xs)


def validate(path, mode):
    probe = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(path)
    ]))
    video = [s for s in probe["streams"] if s["codec_type"] == "video"]
    audio = [s for s in probe["streams"] if s["codec_type"] == "audio"]
    assert len(video) == len(audio) == 1, "Exactly one video and audio stream required"
    assert (video[0]["codec_name"], video[0]["width"], video[0]["height"],
            video[0]["pix_fmt"]) == ("h264", 1280, 720, "yuv420p")
    assert audio[0]["codec_name"] == "aac"
    duration = float(probe["format"]["duration"])
    assert abs(duration - 6.25) < 0.18, duration

    # Check actual decoded highlight timing (not just a successful export).
    first, gap, second = (frame(path, sec) for sec in (1.1, 3.12, 4.6))
    b1, n1 = yellow_bounds(first)
    bg, ng = yellow_bounds(gap)
    b2, n2 = yellow_bounds(second)
    assert n1 > 1000 and n2 > 1000, (b1, n1, b2, n2)
    assert ng < 100, ("highlight during dialogue gap", bg, ng)
    if mode == "full":
        assert yellow_in_box(first, 128, 108, 384, 180) > 1000
        assert yellow_in_box(first, 704, 396, 448, 216) < 100
        assert yellow_in_box(second, 704, 396, 448, 216) > 1000
        assert yellow_in_box(second, 128, 108, 384, 180) < 100
    else:
        # Cinematic mode must enlarge both focused bubble regions.
        # The settled camera can clamp against the frame edges, so check the
        # visible span rather than demanding an exact camera center.
        assert b1[2] - b1[0] > 384 * 1.25, b1
        assert b2[2] - b2[0] > 448 * 1.25, b2

    # Decode the AAC audio, verify correct dialogue order and the silent gap.
    pcm = subprocess.check_output([
        "ffmpeg", "-hide_banner", "-loglevel", "error", "-i", str(path),
        "-map", "0:a:0", "-ac", "1", "-ar", "16000", "-f", "s16le", "-"
    ])
    samples = array.array("h", pcm)
    def window(start, end):
        return samples[round(start * 16000):round(end * 16000)]
    def rms(x):
        return math.sqrt(sum(v*v for v in x) / len(x))
    def energy(x, freq):
        w = 2 * math.pi * freq / 16000
        return math.hypot(sum(v*math.sin(w*i) for i,v in enumerate(x)),
                          sum(v*math.cos(w*i) for i,v in enumerate(x)))
    a, silence, b = window(1, 1.2), window(3.08, 3.17), window(4.5, 4.7)
    assert rms(a) > 1000 and rms(b) > 1000
    assert rms(silence) < 100, ("non-silent gap", rms(silence))
    assert energy(a, 440) > 10 * energy(a, 660)
    assert energy(b, 660) > 10 * energy(b, 440)
    print("SCENARIO_DECODE_PASS", json.dumps({"mode": mode, "duration": duration,
          "video": "1280x720 H.264", "audio": "AAC", "highlight_bounds": [b1, b2],
          "silent_gap": True, "dialogue_order": True}), flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("output", type=Path)
    parser.add_argument("--mode", choices=("full", "cinematic"), default="cinematic")
    args = parser.parse_args()
    ctype, output = request("/api/export-mp4", dict(project, cameraMode=args.mode))
    assert ctype == "video/mp4" and output[4:8] == b"ftyp" and len(output) > 1024
    args.output.write_bytes(output)
    validate(args.output, args.mode)
    print("SCENARIO_FIXTURE_RENDERED", args.mode, len(output), flush=True)
