"""Check install metadata and the assets served by the local app server."""
import json
import struct
import sys
import unittest
from pathlib import Path
from urllib.request import urlopen
from threading import Thread

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from local_server import AppHandler, ThreadingHTTPServer


class AppBrandingTest(unittest.TestCase):
    def test_install_metadata_and_icons(self):
        server = ThreadingHTTPServer(('127.0.0.1', 0), AppHandler)
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            base = f'http://127.0.0.1:{server.server_port}/'
            def get(path):
                with urlopen(base + path) as response:
                    return response.read()
            html = get('').decode().split('</head>', 1)[0]
            self.assertIn('<title>🍏 발췌기!</title>', html)
            self.assertIn('name="apple-mobile-web-app-title" content="🍏 발췌기!"', html)
            self.assertIn('rel="manifest" href="./manifest.webmanifest"', html)
            self.assertIn('rel="icon"', html)
            self.assertIn('rel="apple-touch-icon"', html)
            manifest = json.loads(get('manifest.webmanifest'))
            self.assertEqual(manifest['name'], '🍏 발췌기!')
            self.assertEqual(manifest['short_name'], '🍏 발췌기!')
            self.assertEqual(manifest['display'], 'standalone')
            self.assertEqual(manifest['start_url'], './')
            for icon in manifest['icons']:
                data = get(icon['src'].removeprefix('./'))
                self.assertEqual(data[:8], b'\x89PNG\r\n\x1a\n')
                width, height = struct.unpack('>II', data[16:24])
                self.assertEqual(f'{width}x{height}', icon['sizes'])
            self.assertTrue(get('icons/favicon.svg').startswith(b'<svg'))
            self.assertEqual(struct.unpack('>II', get('icons/favicon.png')[16:24]), (32, 32))
            self.assertEqual(struct.unpack('>II', get('icons/apple-touch-icon.png')[16:24]), (180, 180))
        finally:
            server.shutdown()
            server.server_close()
            thread.join()


if __name__ == '__main__':
    unittest.main()
