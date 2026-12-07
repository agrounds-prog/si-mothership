"""Regression tests for SI+ native MP4 storage and classroom playback."""
import io
import tempfile
import unittest
from pathlib import Path

from aiohttp import FormData, web
from aiohttp.test_utils import TestClient, TestServer

from si_plus_video_server import install


class SiPlusVideoTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        app = web.Application(client_max_size=190 * 1024 * 1024)
        install(app, self.tmp.name, lambda request: request.headers.get("X-Test-Teacher") == "yes")
        self.client = TestClient(TestServer(app))
        await self.client.start_server()

    async def asyncTearDown(self):
        await self.client.close()
        self.tmp.cleanup()

    @staticmethod
    def payload(name="comic.mp4", data=None):
        if data is None:
            data = b"\\x00\\x00\\x00\\x18ftypisom" + b"\\x00" * 32
        form = FormData()
        form.add_field("video", io.BytesIO(data), filename=name, content_type="video/mp4")
        return form

    async def test_upload_requires_teacher(self):
        response = await self.client.post("/api/si-plus/videos", data=self.payload())
        self.assertEqual(response.status, 401)

    async def test_reject_non_mp4(self):
        response = await self.client.post("/api/si-plus/videos", data=self.payload("comic.txt"), headers={"X-Test-Teacher": "yes"})
        self.assertEqual(response.status, 400)

    async def test_reject_invalid_container_and_cleanup(self):
        response = await self.client.post("/api/si-plus/videos", data=self.payload(data=b"not an mp4"), headers={"X-Test-Teacher": "yes"})
        self.assertEqual(response.status, 400)
        self.assertFalse(list((Path(self.tmp.name) / "si_plus_videos").glob("*.mp4")))

    async def test_upload_stream_and_range(self):
        data = b"\\x00\\x00\\x00\\x18ftypisom" + b"\\x00" * 32
        response = await self.client.post("/api/si-plus/videos", data=self.payload(data=data), headers={"X-Test-Teacher": "yes"})
        self.assertEqual(response.status, 200)
        url = (await response.json())["url"]
        self.assertTrue((Path(self.tmp.name) / "si_plus_videos" / url.rsplit("/", 1)[-1]).exists())
        playback = await self.client.get(url, headers={"Range": "bytes=0-11"})
        self.assertEqual(playback.status, 206)
        self.assertEqual(await playback.read(), data[:12])

    async def test_reject_invalid_video_id(self):
        response = await self.client.get("/api/si-plus/videos/" + "g" * 32 + ".mp4")
        self.assertEqual(response.status, 404)


if __name__ == "__main__":
    unittest.main()
