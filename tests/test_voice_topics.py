"""Test with mock voice provider. No network or user data."""
import os, sys, tempfile
from pathlib import Path
from unittest.mock import patch
from fastapi.testclient import TestClient
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
with tempfile.TemporaryDirectory() as d:
    os.environ["REPORTMITRA_DB"]=str(Path(d)/"audit.sqlite3")
    import serve
    c=TestClient(serve.app,base_url="http://localhost")
    assert c.post("/api/account/guest",json={}).status_code==200
    with patch("serve.edge_tts",object()),patch("serve.generate_audio",return_value=b"ID3fake") as tts:
        for lang in ("en","te","hi"):
            assert c.post("/api/voice",json={"lang":lang,"consent":True,"topic":"hb"}).status_code==200
        tts.assert_awaited_with(serve.HINDI_TOPICS["hb"],"hi")
        assert c.post("/api/voice",json={"lang":"hi","consent":True,"fictional":True,"text":"synthetic marker 12.3"}).status_code==400
        assert c.post("/api/voice",json={"lang":"hi","consent":True,"topic":"hb","text":"synthetic marker"}).status_code==400
        assert tts.await_count==3
    print("Guest Hindi/English/Telugu topic voice and arbitrary-text rejection passed (mock provider).")
