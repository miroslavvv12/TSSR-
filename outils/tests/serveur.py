"""Petit serveur local pour les tests : les pages y ont les mêmes droits qu'en ligne."""
import functools, http.server, threading


class Muet(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.webmanifest': 'application/manifest+json'}
    def log_message(self, *a): pass


class Serveur(http.server.ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True
    def handle_error(self, *a): pass


def allume(dossier, port):
    s = Serveur(('127.0.0.1', port), functools.partial(Muet, directory=dossier))
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s


def eteint(s):
    s.shutdown()
    s.server_close()
