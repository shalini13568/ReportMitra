"""Optional integration test. Run after SETUP_PRIVATE_VOICES, or pass REPORTMITRA_TEST_VOICE_DIR."""
import io
import os
import sys
import tempfile
import wave
from pathlib import Path

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from fastapi.testclient import TestClient

with tempfile.TemporaryDirectory() as tmp:
    os.environ["REPORTMITRA_DB"]=str(Path(tmp)/"accounts.sqlite3")
    import serve,private_voice
    if os.environ.get("REPORTMITRA_TEST_VOICE_DIR"):
        private_voice.MODEL_DIR=Path(os.environ["REPORTMITRA_TEST_VOICE_DIR"])
    client=TestClient(serve.app,base_url="http://127.0.0.1:8080")
    body={"lang":"te","text":"నమస్కారం. రిపోర్ట్ మిత్రకు స్వాగతం.","speed":.9,"consent":True}
    assert client.post("/api/voice/private",json=body).status_code==401
    assert client.post("/api/account/register",json={"email":"diagnostic@example.test","password":"TestOnlyPassword!"}).status_code==200
    assert client.get("/api/voice/capabilities").json()["private_neural"]=={"te":True,"en":True,"hi":True}
    assert client.post("/api/voice/private",json=body,headers={"Origin":"https://bad.invalid"}).status_code==403
    for lang,text in [("te","నమస్కారం. మీ ధృవీకరించిన విలువ పదకొండు పాయింట్ రెండు."),("en","Your verified fictional result is eleven point two."),("hi","नमस्ते। यह एक काल्पनिक परिणाम है।")]:
        response=client.post("/api/voice/private",json={"lang":lang,"text":text,"speed":.9,"consent":True})
        assert response.status_code==200,response.text
        assert response.headers["content-type"]=="audio/wav"
        assert response.headers["cache-control"]=="no-store"
        with wave.open(io.BytesIO(response.content),"rb") as wav:
            assert wav.getnframes()>0 and wav.getframerate()>=16000
            print(f"{lang}: actual private WAV generated, {wav.getframerate()} Hz, {wav.getnframes()/wav.getframerate():.2f} seconds")
    assert client.post("/api/account/logout",json={}).status_code==200
    assert client.post("/api/voice/private",json=body).status_code==401
