"""Synthetic, mocked online narration checks; does not contact a provider."""
import os, sys, tempfile, base64
from pathlib import Path
from unittest.mock import patch
from fastapi.testclient import TestClient
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
with tempfile.TemporaryDirectory() as d:
    os.environ["REPORTMITRA_DB"]=str(Path(d)/"accounts.sqlite3")
    os.environ.pop("REPORTMITRA_ALLOW_ONLINE_FULL_VOICE",None)
    import serve
    c=TestClient(serve.app,base_url="https://localhost")
    route="/api/voice/online-full"
    body={"segments":["Synthetic hemoglobin 12.3"],"lang":"en","consent":True,"deidentified":True}
    with patch("serve.edge_tts",object()), patch("serve.generate_audio",return_value=b"ID3mock") as generate:
        assert c.post(route,json=body).status_code==401
        assert c.post("/api/account/guest",json={}).status_code==200
        assert not c.get("/api/voice/capabilities").json()["online_full"]
        assert c.post(route,json=body).status_code==403
        os.environ["REPORTMITRA_ALLOW_ONLINE_FULL_VOICE"]="1"
        assert c.get("/api/voice/capabilities").json()["online_full"]
        assert c.post(route,json=body,headers={"Origin":"https://elsewhere.invalid"}).status_code==403
        for change in ({"consent":False},{"deidentified":False},{"lang":"xx"},{"segments":[]},{"segments":[""]}):
            assert c.post(route,json={**body,**change}).status_code==422
        assert c.post(route,json={**body,"segments":["a"*2000]*3}).status_code==400
        generate.assert_not_awaited()
        for lang in ("en","te","hi"):
            result=c.post(route,json={**body,"lang":lang})
            assert result.status_code==200, result.text
            assert result.headers["cache-control"]=="no-store"
            assert base64.b64decode(result.json()["clips"][0])==b"ID3mock"
            generate.assert_awaited_with(body["segments"][0],lang)
        assert c.post("/api/voice",json={"text":"synthetic result","lang":"en","consent":True}).status_code==400
        for _ in range(5):
            assert c.post(route,json=body).status_code==200
        assert c.post(route,json=body).status_code==429
    print("Full online voice: opt-in, consent, session, origin, limits, language routing, and definition-only route passed (mocked).")
