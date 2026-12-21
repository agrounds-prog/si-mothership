"""Non-persistent production smoke test using generated fixtures only."""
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

BASE = "https://scenario-builder-web-production.up.railway.app"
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
        out.writeframes(b"".join(struct.pack("<h", int(6000*math.sin(2*math.pi*freq*i/16000))) for i in range(16000)))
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

ctype, data = request("/health")
assert ctype=="application/json"
assert json.loads(data).get("ok") is True
print("LIVE_HEALTH_PASS", flush=True)
ctype, body=request("/")
expected=Path("scenario-builder/index.html").read_bytes()
assert ctype=="text/html" and hashlib.sha256(body).digest()==hashlib.sha256(expected).digest(), "Live editor does not match the deployed approved source"
print("LIVE_EDITOR_MATCH_PASS", flush=True)
project={
    "title":"Synthetic release QA",
    "image":uri("image/png",png()),
    "gapSeconds":0.25,
    "bubbles":[
        {"id":"qa-a","label":"QA A","prompt":"Synthetic A","x":0.10,"y":0.15,"w":0.30,"h":0.25,"audio":uri("audio/wav",wav(440))},
        {"id":"qa-b","label":"QA B","prompt":"Synthetic B","x":0.55,"y":0.55,"w":0.35,"h":0.30,"audio":uri("audio/wav",wav(660))},
    ]
}
with tempfile.TemporaryDirectory(prefix="scenario-release-smoke-") as folder:
    samples={}
    for mode in ("full","cinematic"):
        ctype, output=request("/api/export-mp4",dict(project,cameraMode=mode))
        assert ctype=="video/mp4" and len(output)>1024 and output[4:8]==b"ftyp", "Invalid MP4 response"
        path=Path(folder)/(mode+".mp4")
        path.write_bytes(output)
        metadata=json.loads(subprocess.check_output(["ffprobe","-v","error","-show_streams","-show_format","-of","json",str(path)]))
        video=next(s for s in metadata["streams"] if s["codec_type"]=="video")
        audio=next(s for s in metadata["streams"] if s["codec_type"]=="audio")
        duration=float(metadata["format"]["duration"])
        assert (video["codec_name"],video["width"],video["height"])==("h264",1280,720)
        assert audio["codec_name"]=="aac" and 2.10<=duration<=2.40
        a,b=frame(path,.50),frame(path,1.75)
        assert len(a)==len(b)==1280*720*3 and a!=b, "Expected distinct dialogue frames"
        if mode=="full":
            assert yellow_in_box(a,128,108,384,180)>200, "First bubble highlight missing"
            assert yellow_in_box(b,704,396,448,216)>200, "Second bubble highlight missing"
        samples[mode]=a
        print(f"LIVE_MP4_PASS {mode} 1280x720 H264/AAC {duration:.2f}s {len(output)} bytes",flush=True)
    assert samples["full"]!=samples["cinematic"], "Cinematic camera frame should differ from full view"
    print("LIVE_FOCUS_AND_CINEMATIC_PASS",flush=True)
