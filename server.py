#!/usr/bin/env python3
"""Static game server + prize claim API (saves claims and emails etrade@kingdomdatesuae.com)."""
from __future__ import annotations

import json
import os
import smtplib
import ssl
from datetime import datetime, timezone
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent
DATA_DIR = ROOT / 'data'
CLAIMS_FILE = DATA_DIR / 'claims.json'
CONFIG_FILE = ROOT / 'config' / 'email.json'
RECIPIENT = 'etrade@kingdomdatesuae.com'
PORT = int(os.environ.get('PORT', '8765'))


def load_email_config() -> dict | None:
    if not CONFIG_FILE.exists():
        return None
    try:
        cfg = json.loads(CONFIG_FILE.read_text(encoding='utf-8'))
        required = ('smtp_host', 'smtp_port', 'smtp_user', 'smtp_password', 'smtp_from')
        if all(cfg.get(k) for k in required):
            return cfg
    except (json.JSONDecodeError, OSError):
        pass
    return None


def save_claim(claim: dict) -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    claims: list = []
    if CLAIMS_FILE.exists():
        try:
            claims = json.loads(CLAIMS_FILE.read_text(encoding='utf-8'))
        except json.JSONDecodeError:
            claims = []
    claims.append(claim)
    CLAIMS_FILE.write_text(json.dumps(claims, indent=2), encoding='utf-8')


def build_email_body(claim: dict) -> tuple[str, str]:
    rows = [
        ('Full Name', claim['full_name']),
        ('Phone', claim['phone']),
        ('Email', claim['email']),
        ('Prize Product', claim['prize_product']),
        ('Product ID', claim.get('product_id', '')),
        ('Goals Scored', str(claim.get('goals_scored', ''))),
        ('Saves Blocked', str(claim.get('saves_blocked', ''))),
        ('Submitted At', claim['submitted_at']),
    ]
    text = 'Choco Dubai Penalty Shootout — Prize Claim\n\n'
    text += '\n'.join(f'{label}: {value}' for label, value in rows)

    html_rows = ''.join(
        f'<tr><td style="padding:8px;border:1px solid #ddd;"><strong>{label}</strong></td>'
        f'<td style="padding:8px;border:1px solid #ddd;">{value}</td></tr>'
        for label, value in rows
    )
    html = (
        '<html><body style="font-family:Arial,sans-serif;">'
        '<h2>Choco Dubai Penalty Shootout — Prize Claim</h2>'
        f'<table style="border-collapse:collapse;">{html_rows}</table>'
        '</body></html>'
    )
    return text, html


def send_claim_email(claim: dict) -> bool:
    cfg = load_email_config()
    if not cfg:
        return False

    text, html = build_email_body(claim)
    msg = MIMEMultipart('alternative')
    msg['Subject'] = 'Choco Dubai Penalty Shootout — Prize Claim'
    msg['From'] = cfg['smtp_from']
    msg['To'] = RECIPIENT
    msg['Reply-To'] = claim['email']
    msg.attach(MIMEText(text, 'plain', 'utf-8'))
    msg.attach(MIMEText(html, 'html', 'utf-8'))

    context = ssl.create_default_context()
    with smtplib.SMTP(cfg['smtp_host'], int(cfg['smtp_port']), timeout=20) as smtp:
        smtp.ehlo()
        if cfg.get('smtp_tls', True):
            smtp.starttls(context=context)
            smtp.ehlo()
        smtp.login(cfg['smtp_user'], cfg['smtp_password'])
        smtp.sendmail(cfg['smtp_from'], [RECIPIENT], msg.as_string())
    return True


class GameHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self) -> None:
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        super().end_headers()

    def do_OPTIONS(self) -> None:
        self.send_response(204)
        self.end_headers()

    def do_POST(self) -> None:
        if urlparse(self.path).path != '/api/claim':
            self.send_error(404, 'Not Found')
            return

        length = int(self.headers.get('Content-Length', 0))
        try:
            payload = json.loads(self.rfile.read(length).decode('utf-8'))
        except (json.JSONDecodeError, UnicodeDecodeError):
            self._json_response(400, {'success': False, 'message': 'Invalid JSON'})
            return

        full_name = (payload.get('full_name') or '').strip()
        phone = (payload.get('phone') or '').strip()
        email = (payload.get('email') or '').strip()
        prize_product = (payload.get('prize_product') or '').strip()

        if len(full_name) < 2:
            self._json_response(400, {'success': False, 'message': 'Please enter your full name'})
            return
        if sum(ch.isdigit() for ch in phone) < 7:
            self._json_response(400, {'success': False, 'message': 'Please enter a valid phone number'})
            return
        if '@' not in email or '.' not in email.split('@')[-1]:
            self._json_response(400, {'success': False, 'message': 'Please enter a valid email address'})
            return
        if not prize_product:
            self._json_response(400, {'success': False, 'message': 'Missing prize product'})
            return

        claim = {
            'full_name': full_name,
            'phone': phone,
            'email': email,
            'prize_product': prize_product,
            'product_id': payload.get('product_id', ''),
            'goals_scored': payload.get('goals_scored', ''),
            'saves_blocked': payload.get('saves_blocked', ''),
            'submitted_at': datetime.now(timezone.utc).isoformat(),
        }

        try:
            save_claim(claim)
            emailed = send_claim_email(claim)
            self._json_response(200, {
                'success': True,
                'emailed': emailed,
                'message': 'Claim received' if emailed else 'Claim saved — configure config/email.json to enable email delivery',
            })
        except smtplib.SMTPException as exc:
            self._json_response(200, {
                'success': True,
                'emailed': False,
                'message': f'Claim saved locally. Email failed: {exc}',
            })
        except OSError as exc:
            self._json_response(500, {'success': False, 'message': str(exc)})

    def _json_response(self, code: int, data: dict) -> None:
        body = json.dumps(data).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, fmt: str, *args) -> None:
        print(f'[{self.log_date_time_string()}] {fmt % args}')


def main() -> None:
    os.chdir(ROOT)
    server = ThreadingHTTPServer(('0.0.0.0', PORT), GameHandler)
    print(f'Serving Choco Dubai Shootout at http://localhost:{PORT}/index.html')
    print(f'Prize claims -> {CLAIMS_FILE}')
    if load_email_config():
        print(f'Email delivery enabled -> {RECIPIENT}')
    else:
        print(f'Email not configured — copy config/email.example.json to config/email.json')
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print('\nStopped.')


if __name__ == '__main__':
    main()
