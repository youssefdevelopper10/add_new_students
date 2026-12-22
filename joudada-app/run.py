"""Start Fiches.ma:  python run.py

Local:  http://127.0.0.1:5000
Same Wi-Fi (LAN):  http://<ton-IP-locale>:5000  (écoute sur 0.0.0.0 par défaut)
"""

import os

from server.app import create_app

app = create_app()

if __name__ == "__main__":
    app.run(
        host=os.environ.get("HOST", "0.0.0.0"),
        port=int(os.environ.get("PORT", "5000")),
        debug=os.environ.get("FLASK_DEBUG", "0") == "1",
    )
