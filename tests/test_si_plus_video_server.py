import asyncio
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace

from aiohttp import web
from aiohttp.test_utils import TestClient, TestServer
import si_plus_video_server


class VideoUploadTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.temp = tempfile.TemporaryDirectory()
        app = web.Application(client_max_size=190 * 1024 * 1024)
        si_plus_video_server.install(app, Path(self.temp.name), lambda request: request.headers.get("X-Test-Teacher") == "yes")
        self.client = TestClient(TestServer(app))
        await self.client.start_server()

    async def asyncTearDown(self):
        await self.client.close()
        self.temp.cleanup()

    async def test_auth_and_persistent_mp4_stream(self):
        import aiohttp
        payload = b"\x00\x00\x00\x18ftypisom" + b"\x00" * 64
        form = aiohttp.FormData()
        form.add_field("video", payload, filename="comic.mp4", content_type="video/mp4")
        denied = await self.client.post("/api/si-plus/videos", data=form)
        self.assertEqual(denied.status, 401)
        form = aiohttp.FormData()
        form.add_field("video", payload, filename="comic.mp4", content_type="video/mp4")
        response = await self.client.post("/api/si-plus/videos", data=form, headers={"X-Test-Teacher": "yes"})
        self.assertEqual(response.status, 200)
        url = (await response.json())["url"]
        full = await self.client.get(url)
        self.assertEqual(full.status, 200)
        self.assertEqual(await full.read(), payload)
        partial = await self.client.get(url, headers={"Range": "bytes=0-11"})
        self.assertEqual(partial.status, 206)
        self.assertEqual(await partial.read(), payload[:12])

    async def test_reject_invalid_container(self):
        import aiohttp
        form = aiohttp.FormData()
        form.add_field("video", b"not an mp4", filename="fake.mp4", content_type="video/mp4")
        response = await self.client.post("/api/si-plus/videos", data=form, headers={"X-Test-Teacher": "yes"})
        self.assertEqual(response.status, 400)
        self.assertFalse(list((Path(self.temp.name) / "si_plus_videos").glob("*.mp4")))


if __name__ == "__main__":
    unittest.main()
