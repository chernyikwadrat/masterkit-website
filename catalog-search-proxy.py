from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlencode, urlparse
from urllib.request import Request, urlopen
import json
import re
from html import unescape


REMOTE_URL = "https://masterkit.it/"
CALLBACK_RE = re.compile(r"^[A-Za-z_$][\w$]*$")
REMOTE_HEADERS = {
    "Accept": "application/json, text/javascript, */*; q=0.01",
    "Referer": "https://masterkit.it/cartree",
    "User-Agent": "Mozilla/5.0",
    "X-Requested-With": "XMLHttpRequest",
}
manufacturer_cache = None
model_cache = {}


class CatalogSearchHandler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if urlparse(self.path).path == "/__masterkit-suggest":
            self.handle_suggestions()
            return
        if urlparse(self.path).path == "/__masterkit-model-suggest":
            self.handle_model_suggestions()
            return
        super().do_GET()

    @staticmethod
    def remote_json(params):
        request = Request(f"{REMOTE_URL}?{urlencode(params)}", headers=REMOTE_HEADERS)
        with urlopen(request, timeout=6) as response:
            return json.loads(response.read().decode("utf-8"))

    @staticmethod
    def manufacturers():
        global manufacturer_cache
        if manufacturer_cache is not None:
            return manufacturer_cache
        request = Request(f"{REMOTE_URL}cartree", headers=REMOTE_HEADERS)
        with urlopen(request, timeout=6) as response:
            html = response.read().decode("utf-8")
        start = html.find('id="choiceManufacturers"')
        end = html.find("</select>", start)
        block = html[start:end if end != -1 else None]
        manufacturer_cache = [
            {"id": value, "name": unescape(name).strip().upper()}
            for value, name in re.findall(r'<option\s+value="([^"]+)"[^>]*>\s*([^<]+?)\s*</option>', block)
            if value and name.strip() and name.strip().upper() != "МАРКА"
        ]
        return manufacturer_cache

    @classmethod
    def model_values(cls, manufacturer_id, manufacturer_name):
        if manufacturer_id not in model_cache:
            payload = cls.remote_json({
                "action": "carTree/car/models",
                "manufacturerId": manufacturer_id,
            })
            models = payload.get("models", []) if isinstance(payload, dict) else []
            model_cache[manufacturer_id] = [
                f"{manufacturer_name} {model.get('selectorValue', '')}".strip()
                for model in models
                if isinstance(model, dict) and model.get("selectorValue")
            ]
        return model_cache[manufacturer_id]

    def handle_model_suggestions(self):
        params = parse_qs(urlparse(self.path).query)
        query = params.get("q", [""])[0].strip().upper()
        callback = params.get("callback", ["callback"])[0]
        if not CALLBACK_RE.fullmatch(callback):
            callback = "callback"

        values = []
        if len(query) >= 2:
            try:
                brand_query = query.split()[0]
                brand = next((item for item in self.manufacturers() if item["name"].startswith(brand_query)), None)
                if brand:
                    values = [
                        value for value in self.model_values(brand["id"], brand["name"])
                        if value.startswith(query)
                    ][:12]
            except (OSError, ValueError, json.JSONDecodeError):
                values = []

        payload = {"result": [{"value": value, "type": "car"} for value in values]}
        body = f"{callback}({json.dumps(payload, ensure_ascii=False)});".encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/javascript; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def handle_suggestions(self):
        params = parse_qs(urlparse(self.path).query)
        query = params.get("q", [""])[0].strip().upper()
        callback = params.get("callback", ["callback"])[0]
        if not CALLBACK_RE.fullmatch(callback):
            callback = "callback"

        payload = {"result": []}
        minimum_length = 2 if params.get("mode", [""])[0] == "engine" else 3
        if len(query) >= minimum_length:
            try:
                payload = self.remote_json({
                    "action": "carTree/search/tip",
                    "q": query,
                    "uc": "true",
                })
                if params.get("mode", [""])[0] == "engine" and isinstance(payload, dict):
                    payload["result"] = [
                        item for item in payload.get("result", [])
                        if isinstance(item, dict) and item.get("type") == "motorCode"
                    ]
            except (OSError, ValueError, json.JSONDecodeError):
                payload = {"result": []}

        body = f"{callback}({json.dumps(payload, ensure_ascii=False)});".encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/javascript; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", 8766), CatalogSearchHandler).serve_forever()
