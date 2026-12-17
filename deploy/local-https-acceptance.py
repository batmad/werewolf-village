#!/usr/bin/env python3
"""Run the production-mode application and its Nginx proxy on loopback only.

A short-lived local certificate is explicitly trusted for this run. This checks
TLS, the actual proxy configuration and SSE; it is not public HTTPS acceptance.
Requires Node >=22.13, Python 3, nginx and openssl. Never touches live data.
"""
import os
from pathlib import Path
import shutil
import socket
import ssl
import subprocess
import tempfile
import time
import urllib.request

ROOT = Path(__file__).resolve().parents[1]


def free_port():
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', 0))
        return sock.getsockname()[1]


def wait_ready(url, process, context=None):
    deadline = time.monotonic() + 12
    while time.monotonic() < deadline:
        if process.poll() is not None:
            raise RuntimeError(f'Process exited: {process.returncode}')
        try:
            with urllib.request.urlopen(url + '/ready', timeout=0.5, context=context) as response:
                if response.status == 200:
                    return
        except (OSError, ValueError):
            time.sleep(0.15)
    raise RuntimeError(f'Readiness timeout: {url}')


def stop(process):
    if process is not None and process.poll() is None:
        process.terminate()
        try:
            process.wait(timeout=8)
        except subprocess.TimeoutExpired:
            process.kill()
            process.wait(timeout=5)


def quoted(path):
    # Nginx accepts double-quoted literal filesystem paths.
    return '"' + str(path).replace('\\', '\\\\').replace('"', '\\"').replace('$', '\\$') + '"'


def main():
    for binary in ('node', 'nginx', 'openssl'):
        if not shutil.which(binary):
            raise RuntimeError(f'Missing dependency: {binary}')
    # Production preflight rejects /tmp and other ephemeral paths; the test
    # creates a private directory in the checkout and always removes it.
    base_dir = Path(os.environ.get('WEREWOLF_HTTPS_TEST_DIR', str(ROOT.parent))).resolve(strict=True)
    if not base_dir.is_dir():
        raise RuntimeError('WEREWOLF_HTTPS_TEST_DIR must be an existing directory')
    if any(base_dir.is_relative_to(Path(d)) for d in ('/tmp', '/var/tmp', '/run', '/dev/shm')) or 'public' in base_dir.parts:
        raise RuntimeError('Choose a private, non-ephemeral test directory via WEREWOLF_HTTPS_TEST_DIR')
    with tempfile.TemporaryDirectory(prefix='.local-https-', dir=base_dir) as name:
        work = Path(name)
        cert, key = work / 'test-cert.pem', work / 'test-key.pem'
        subprocess.run(['openssl', 'req', '-x509', '-newkey', 'rsa:2048', '-nodes',
                        '-keyout', str(key), '-out', str(cert), '-days', '1',
                        '-subj', '/CN=localhost', '-addext', 'subjectAltName=DNS:localhost,IP:127.0.0.1'],
                       check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=15)
        app_port, tls_port = free_port(), free_port()
        while tls_port == app_port:
            tls_port = free_port()
        for directory in ('body', 'proxy', 'fastcgi', 'uwsgi', 'scgi'):
            (work / directory).mkdir()
        snippet = (ROOT / 'deploy/nginx-location.conf').read_text()
        assert snippet.count('http://127.0.0.1:3000') == 1
        snippet = snippet.replace('http://127.0.0.1:3000', f'http://127.0.0.1:{app_port}')
        conf = work / 'nginx.conf'
        conf.write_text(f'''worker_processes 1;
pid {quoted(work / 'nginx.pid')};
error_log {quoted(work / 'nginx-error.log')};
events {{ worker_connections 128; }}
http {{
 access_log off;
 client_body_temp_path {quoted(work / 'body')};
 proxy_temp_path {quoted(work / 'proxy')};
 fastcgi_temp_path {quoted(work / 'fastcgi')};
 uwsgi_temp_path {quoted(work / 'uwsgi')};
 scgi_temp_path {quoted(work / 'scgi')};
 server {{
   listen 127.0.0.1:{tls_port} ssl;
   server_name localhost;
   ssl_certificate {quoted(cert)};
   ssl_certificate_key {quoted(key)};
   ssl_protocols TLSv1.2 TLSv1.3;
   {snippet}
 }}
}}
''')
        subprocess.run(['nginx', '-t', '-c', str(conf), '-p', str(work)], check=True, timeout=10)
        env = dict(os.environ, NODE_ENV='production', HOST='127.0.0.1', PORT=str(app_port),
                   STATE_BACKEND='sqlite', STATE_FILE=str(work / 'sessions.sqlite'),
                   CONTAINERIZED='false', TRUSTED_PROXY_IPS='127.0.0.1')
        app = proxy = None
        try:
            with (work / 'app.log').open('w') as log:
                app = subprocess.Popen(['node', 'server.js'], cwd=ROOT, env=env, stdout=log, stderr=subprocess.STDOUT)
                wait_ready(f'http://127.0.0.1:{app_port}', app)
                proxy = subprocess.Popen(['nginx', '-c', str(conf), '-p', str(work), '-g', 'daemon off;'], stdout=log, stderr=subprocess.STDOUT)
                base = f'https://127.0.0.1:{tls_port}'
                ctx = ssl.create_default_context(cafile=str(cert))
                wait_ready(base, proxy, ctx)
                print('PASS real Nginx TLS proxy with certificate verification', flush=True)
                # Do not disable certificate verification. Explicitly trust the
                # generated certificate for these short-lived Node processes.
                child_env = dict(os.environ, NODE_EXTRA_CA_CERTS=str(cert), NODE_TLS_REJECT_UNAUTHORIZED='1')
                for script in ('smoke.mjs', 'production-acceptance.mjs', 'production-gameplay-acceptance.mjs'):
                    subprocess.run(['node', 'deploy/' + script, base], cwd=ROOT, env=child_env, check=True, timeout=30)
                subprocess.run(['node', 'deploy/production-gameplay-acceptance.mjs', base, '15'], cwd=ROOT, env=child_env, check=True, timeout=30)
                print('PASS local HTTPS acceptance (not public staging)', flush=True)
        except Exception:
            for filename in ('app.log', 'nginx-error.log'):
                file = work / filename
                if file.exists():
                    print(file.read_text(errors='replace')[-5000:], flush=True)
            raise
        finally:
            stop(proxy)
            stop(app)


if __name__ == '__main__':
    main()
