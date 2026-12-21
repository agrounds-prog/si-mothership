"""Render an original synthetic scenario from a local disposable test server."""
import base64
import hashlib
import io
import json
import math
from pathlib import Path
import struct
import subprocess
import tempfile
import urllib.request
import wave
import zlib

BASE = "http://127.0.0.1:8878"
import sys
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

ctype, output=request("/api/export-mp4",dict(project,cameraMode="cinematic"))
assert ctype=="video/mp4" and output[4:8]==b"ftyp" and len(output)>1024
Path(sys.argv[1]).write_bytes(output)
print("SCENARIO_FIXTURE_RENDERED",len(output),flush=True)
