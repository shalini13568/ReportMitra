"""Check three local voice routes with a fake neural engine; no patient data or network."""
import os, sys, tempfile
from pathlib import Path
from unittest.mock import patch
from fastapi.testclient import TestClient
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
with tempfile.TemporaryDirectory() as d:
    os.environ["REPORTMITRA_DB"]=str(Path(d)/"test.sqlite3")
    import serve, private_voice
    assert private_voice.MODELS=={"te":"te_IN-padmavathi-medium","en":"en_US-amy-medium","hi":"hi_IN-priyamvada-medium"}
    assert set(serve.VOICES)==set(private_voice.MODELS)
    c=TestClient(serve.app,base_url="http://localhost")
    assert c.post("/api/account/guest",json={}).status_code==200
    with patch("private_voice.available",return_value=True),patch("private_voice.synthesize",return_value=b"RIFFfake") as synth:
        assert all(c.get("/api/voice/capabilities").json()["private_neural"].values())
        for lang in ("te","hi","en"):
            body={"text":"Fictional sample only","lang":lang,"consent":True}
            r=c.post("/api/voice/private",json=body)
            assert r.status_code==200 and r.headers["cache-control"]=="no-store"
            synth.assert_called_with(body["text"],lang,.85)
            body.pop("consent")
            assert c.post("/api/voice/private",json=body).status_code==422
        assert synth.call_count==3
    print("Three local neural routes, gentle default rate, guest and consent checks passed (mock synthesis).")
