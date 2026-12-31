"""Uses two test clients, an isolated database and mocked speech only."""
import os, sys, tempfile, time
from pathlib import Path
from unittest.mock import patch
from fastapi.testclient import TestClient
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
with tempfile.TemporaryDirectory() as d:
    os.environ["REPORTMITRA_DB"]=str(Path(d)/"accounts.sqlite3")
    os.environ["REPORTMITRA_HOSTS"]="hosted.example.test"
    os.environ.pop("REPORTMITRA_ALLOW_HOSTED_PRIVATE_VOICE",None)
    import serve,accounts
    a=TestClient(serve.app,base_url="https://localhost")
    b=TestClient(serve.app,base_url="https://localhost")
    for c in (a,b):
        response=c.post("/api/account/guest",json={})
        assert response.status_code==200 and response.json()=={"email":"guest"}
        assert "secure" in response.headers["set-cookie"].lower()
        assert "httponly" in response.headers["set-cookie"].lower()
        assert response.headers["cache-control"]=="no-store"
    assert a.cookies[accounts.COOKIE]!=b.cookies[accounts.COOKIE]
    with accounts.db() as con:
        rows=con.execute("SELECT user_id,token_hash FROM sessions").fetchall()
        assert len(rows)==2 and rows[0][0]!=rows[1][0]
        assert a.cookies[accounts.COOKIE] not in [r[1] for r in rows]
    a.post("/api/account/logout",json={})
    assert a.get("/api/account/me").status_code==401
    assert b.get("/api/account/me").status_code==200
    with accounts.db() as con:
        assert con.execute("SELECT count(*) FROM users").fetchone()[0]==1
        con.execute("UPDATE sessions SET expires_at=?",(int(time.time())-1,))
    assert b.get("/api/account/me").status_code==401
    with accounts.db() as con:
        assert con.execute("SELECT count(*) FROM users").fetchone()[0]==0
        assert con.execute("SELECT count(*) FROM sessions").fetchone()[0]==0
    r=TestClient(serve.app,base_url="https://hosted.example.test")
    assert r.post("/api/account/guest",json={}).status_code==200
    assert r.get("/api/voice/capabilities").json()["private_neural"]=={"te":False,"en":False,"hi":False}
    assert r.post("/api/voice/private",json={"text":"fictional audit marker","lang":"te","consent":True}).status_code==403
    assert r.post("/api/voice/private",json={"text":"fictional marker","lang":"te"}).status_code==422
    with patch("serve.edge_tts",object()),patch("serve.generate_audio",return_value=b"ID3mock") as g:
        assert r.post("/api/voice",json={"lang":"te","fictional":True,"consent":True,"text":"synthetic result 12.345"}).status_code==400
        g.assert_not_awaited()
    assert r.post("/api/extract",content=b"SYNTHETIC_FILE_MARKER").status_code in (404,405)
    assert all(p.name.startswith("accounts.sqlite3") for p in Path(d).iterdir())
    assert b"SYNTHETIC_FILE_MARKER" not in Path(accounts.DB_PATH).read_bytes()
    print("Guest session isolation, expiry, logout deletion, secure cookies, hosted private-voice restriction, no report upload route, and synthetic marker non-persistence passed.")
