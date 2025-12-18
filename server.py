#!/usr/bin/env python3
"""
Simple HTTP server with proper MIME types for ES modules
"""
import http.server
import socketserver
import mimetypes
import os

# Add JavaScript module MIME type
mimetypes.add_type('application/javascript', '.js')
mimetypes.add_type('application/javascript', '.mjs')

class MyHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        # Add CORS headers
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', '*')
        super().end_headers()

    def guess_type(self, path):
        """Guess the type of a file."""
        mimetype, encoding = mimetypes.guess_type(path)
        
        # Force JavaScript files to have correct MIME type
        if path.endswith('.js'):
            mimetype = 'application/javascript'
        elif path.endswith('.mjs'):
            mimetype = 'application/javascript'
            
        return mimetype, encoding

if __name__ == "__main__":
    PORT = 8001
    
    with socketserver.TCPServer(("", PORT), MyHTTPRequestHandler) as httpd:
        print(f"🚀 Server running at http://localhost:{PORT}/")
        print("📁 Serving files with proper MIME types for ES modules")
        print("🔧 CORS enabled for local development")
        print("Press Ctrl+C to stop")
        
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n🛑 Server stopped")