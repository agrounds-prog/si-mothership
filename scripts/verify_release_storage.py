"""Test production -> release -> production rollback against a temporary classroom DB only."""
import ast
import contextlib
import http.cookiejar
import json
import os
import pathlib
import socket
import subprocess
import sys
import tempfile
import time
import urllib.request

def assignment(source, name):
    for item in ast.parse(source.read_text()).body:
        if isinstance(item, ast.Assign) and any(isinstance(t, ast.Name) and t.id == name for t in item.targets):
            return ast.literal_eval(item.value)
    raise AssertionError(f"Missing {name}")

old, new = (pathlib.Path(p).resolve() for p in sys.argv[1:3])
keys = assignment(old / "server.py", "PERSISTED_STORAGE_KEYS")
public = assignment(old / "server.py", "PUBLIC_STORAGE_KEYS")
key = assignment(old / "server.py", "TEACHER_KEY")
assert keys == assignment(new / "server.py", "PERSISTED_STORAGE_KEYS")
with socket.socket() as sock:
    sock.bind(("127.0.0.1", 0))
    port = sock.getsockname()[1]
base = f"http://127.0.0.1:{port}"

def request(path, client=None, body=None):
    data = None if body is None else json.dumps(body).encode()
    req = urllib.request.Request(base + path, data=data, headers={"Content-Type":"application/json"})
    with (client or urllib.request.build_opener()).open(req, timeout=5) as resp:
        return json.load(resp)

@contextlib.contextmanager
def classroom(source, data_dir):
    env = dict(os.environ, HOST="127.0.0.1", PORT=str(port), MOTHERSHIP_NO_BROWSER="1",
               MOTHERSHIP_DATA_DIR=str(data_dir), MOTHERSHIP_TEACHER_KEY=key, PUBLIC_BASE_URL=base)
    proc = subprocess.Popen([sys.executable, "server.py"], cwd=source, env=env,
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for _ in range(100):
            if proc.poll() is not None:
                raise AssertionError("Local classroom server exited unexpectedly")
            try:
                health = request("/api/health")
                break
            except (OSError, ValueError):
                time.sleep(0.2)
        else:
            raise AssertionError("Local classroom health check timed out")
        client = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
        assert request("/api/teacher/login", client, {"key":key, "remember":False})["ok"]
        yield client, health
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=10)
        except subprocess.TimeoutExpired:
            proc.kill()
            proc.wait()

def save(client, values):
    for name, value in sorted(values.items()):
        assert request("/api/storage", client, {"key":name, "value":value})["ok"]

def verify(client, values):
    response = request("/api/storage", client)
    assert response["scope"] == "teacher" and response["items"] == values
    anonymous = request("/api/storage")
    assert anonymous["scope"] == "public"
    assert anonymous["items"] == {k:v for k,v in values.items() if k in public}

with tempfile.TemporaryDirectory(prefix="mothership-upgrade-") as temp:
    folder = pathlib.Path(temp)
    # These synthetic strings exercise serialization and preservation of every saved key;
    # no student records or production credentials/data are accessed.
    values = {k:json.dumps([{"id":"synthetic-fixture", "label":"Release QA", "key":k}]) for k in keys}
    values["siMothership.activeRosterSet.v1"] = "synthetic-fixture"
    with classroom(old, folder) as (client, before):
        save(client, values)
        verify(client, values)
    print(f"Production server populated and read {len(keys)} persisted keys")
    with classroom(new, folder) as (client, after):
        assert (after["join_code"], after["session_id"]) == (before["join_code"], before["session_id"])
        verify(client, values)
        print("Release reads every stored value and preserves classroom session identity")
        changes = {"siMothership.presentations.v1":json.dumps([{"id":"synthetic-updated","title":"Release edit"}]),
                   "siMothership.matchSets.v1":json.dumps([{"id":"synthetic-match","title":"After upgrade"}])}
        save(client, changes)
        values.update(changes)
        verify(client, values)
    with classroom(old, folder) as (client, restored):
        assert (restored["join_code"], restored["session_id"]) == (before["join_code"], before["session_id"])
        verify(client, values)
    print("Rollback reads all saved keys, new edits and original session identity; anonymous scope remains restricted")
