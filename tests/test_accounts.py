"""Run from the project folder: python -m pip install httpx; python tests/test_accounts.py."""
import os
import sys
import tempfile
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fastapi.testclient import TestClient

with tempfile.TemporaryDirectory() as tmp:
    os.environ["REPORTMITRA_DB"] = str(Path(tmp) / "accounts.sqlite3")
    import serve
    import accounts
    c = TestClient(serve.app, base_url="http://127.0.0.1:8080")
    data = {"email": "student@example.test", "password": "ExamplePassword26!"}
    assert c.get("/api/account/me").status_code == 401
    assert c.get("/api/voice/capabilities").status_code == 401
    assert c.post("/api/account/register", json={**data, "password":"short"}).status_code == 400
    reg = c.post("/api/account/register", json=data)
    assert reg.status_code == 200, reg.text
    assert "httponly" in reg.headers["set-cookie"].lower()
    assert c.get("/api/account/me").json() == {"email":data["email"]}
    assert c.post("/api/account/register", json={**data,"email":data["email"].upper()}).status_code == 409
    with accounts.db() as conn:
        h = conn.execute("SELECT salt,password_hash FROM users WHERE email=?", (data["email"],)).fetchone()
        assert h[1] != data["password"].encode()
        assert h[1] == accounts.password_hash(data["password"],h[0])
    assert c.post("/api/account/logout", json={}).status_code == 200
    assert c.get("/api/account/me").status_code == 401
    assert c.post("/api/account/login",json={**data,"password":"wrongpassword"}).status_code == 401
    assert c.post("/api/account/login",json=data).status_code == 200
    # Confirm the second user is a separate account and the first can still log in.
    second = TestClient(serve.app, base_url="http://127.0.0.1:8080")
    assert second.post("/api/account/register",json={"email":"another@example.test","password":"AnotherPassword26!"}).status_code == 200
    assert second.get("/api/account/me").json()["email"] == "another@example.test"
    assert c.get("/api/account/me").json()["email"] == data["email"]
    assert c.post("/api/account/logout",json={},headers={"Origin":"https://wrong.invalid"}).status_code == 403
    # Real report data is rejected unless the separate sample-data path is explicitly asserted.
    body = {"lang":"te","consent":True,"fictional":False,"topic":"hb"}
    assert c.post("/api/voice",json={**body,"text":"private value 12.3"}).status_code == 400
    assert c.post("/api/voice",json={**body,"consent":False}).status_code == 422
    with patch("serve.edge_tts",object()), patch("serve.generate_audio",return_value=b"ID3mock") as gen:
        r = c.post("/api/voice",json=body)
        assert r.status_code == 200 and r.headers["content-type"]=="audio/mpeg"
        gen.assert_awaited_once_with(serve.TOPICS["hb"][1],"te")
    print("Registration, sign-in, sign-out, separate users, password hashes, and private-report speech boundary passed.")
