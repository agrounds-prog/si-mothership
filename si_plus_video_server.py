"""Native SI+ MP4 upload and playback, persisted on the Mothership data volume."""
from pathlib import Path
from uuid import uuid4
from aiohttp import web

MAX_VIDEO_BYTES = 180 * 1024 * 1024

def install(app, data_dir, teacher_authorized):
    folder = Path(data_dir) / "si_plus_videos"
    folder.mkdir(parents=True, exist_ok=True)

    async def upload(request):
        if not teacher_authorized(request):
            raise web.HTTPUnauthorized(text="Teacher login required")
        reader = await request.multipart()
        part = await reader.next()
        if part is None or part.name != "video":
            raise web.HTTPBadRequest(text="Select an MP4 video")
        name = str(part.filename or "")
        if not name.lower().endswith(".mp4"):
            raise web.HTTPBadRequest(text="Only MP4 videos are supported")
        video_id = uuid4().hex
        dest = folder / (video_id + ".mp4")
        total = 0
        try:
            with dest.open("wb") as out:
                while True:
                    chunk = await part.read_chunk(size=1024 * 1024)
                    if not chunk:
                        break
                    total += len(chunk)
                    if total > MAX_VIDEO_BYTES:
                        raise web.HTTPRequestEntityTooLarge(max_size=MAX_VIDEO_BYTES, actual_size=total)
                    out.write(chunk)
            with dest.open("rb") as f:
                header = f.read(32)
            if len(header) < 12 or header[4:8] != b"ftyp":
                raise web.HTTPBadRequest(text="Invalid MP4 container")
            return web.json_response({"url": "/api/si-plus/videos/" + video_id + ".mp4", "size": total})
        except Exception:
            dest.unlink(missing_ok=True)
            raise

    async def stream(request):
        video_id = request.match_info["video_id"]
        if len(video_id) != 32 or any(c not in "0123456789abcdef" for c in video_id):
            raise web.HTTPNotFound()
        path = folder / (video_id + ".mp4")
        if not path.is_file():
            raise web.HTTPNotFound()
        return web.FileResponse(path, headers={"Cache-Control": "private, max-age=3600", "X-Content-Type-Options": "nosniff", "Content-Type": "video/mp4"})

    app.router.add_post("/api/si-plus/videos", upload)
    app.router.add_get("/api/si-plus/videos/{video_id}.mp4", stream)
