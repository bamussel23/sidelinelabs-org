import json
import time
import os
from http.server import HTTPServer, SimpleHTTPRequestHandler

TELEMETRY_LOG = "/Users/sandbox/logz/aop-meta-routing.jsonl"
PORT = 8081

class TelemetryHandler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path == '/api/telemetry/latest':
            self.send_response(200)
            self.send_header('Content-type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            
            try:
                if not os.path.exists(TELEMETRY_LOG):
                    self.wfile.write(b"{}")
                    return
                    
                with open(TELEMETRY_LOG, 'r') as f:
                    lines = f.readlines()
                    if lines:
                        latest = lines[-1].strip()
                        self.wfile.write(latest.encode('utf-8'))
                    else:
                        self.wfile.write(b"{}")
            except Exception as e:
                self.wfile.write(json.dumps({"error": str(e)}).encode('utf-8'))
        else:
            super().do_GET()

if __name__ == '__main__':
    print(f"Starting server on port {PORT}...")
    server = HTTPServer(('localhost', PORT), TelemetryHandler)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    server.server_close()
