"""Start the local app and open the browser only once it is serving."""
import socket
import threading
import time
import urllib.request
import webbrowser

import uvicorn

HOST, PORT = "127.0.0.1", 8080
URL = f"http://{HOST}:{PORT}"


def open_when_ready():
    for _ in range(100):
        try:
            with urllib.request.urlopen(URL, timeout=1) as response:
                if response.status == 200:
                    webbrowser.open(URL)
                    return
        except OSError:
            time.sleep(.25)
    print(f"Open {URL} manually when the server is ready.")


if __name__ == "__main__":
    with socket.socket() as s:
        if s.connect_ex((HOST, PORT)) == 0:
            raise SystemExit("Port 8080 is already in use. Stop the old ReportMitra server (Ctrl+C) and run this launcher again.")
    print(f"Starting ReportMitra AI at {URL}...", flush=True)
    threading.Thread(target=open_when_ready, daemon=True).start()
    uvicorn.run("serve:app", host=HOST, port=PORT, log_level="info")
