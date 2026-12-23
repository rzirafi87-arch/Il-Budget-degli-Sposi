"""Read-only export of the Production Supabase Auth configuration and of the
attested Vercel sensitive values, encrypted for the existing backup recipient.

Only GET requests are sent to the Supabase Management API. Values never reach
the logs: the log shows HTTP status, key counts and presence flags only.
Decrypt offline with scripts/backup/decrypt-local.py (same format)."""
import base64, datetime, re, hashlib, io, json, os, pathlib, secrets, tarfile, urllib.error, urllib.request
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

REF = 'vsguhivizuneylqhygfk'
API = 'https://api.supabase.com/v1/projects/' + REF
# Required: the run stops if one of these is not readable.
REQUIRED = {'auth_config': '/config/auth', 'api_keys': '/api-keys?reveal=true'}
# Optional: recorded when the plan or project exposes them.
OPTIONAL = {
    'auth_signing_keys': '/config/auth/signing-keys',
    'auth_third_party': '/config/auth/third-party-auth',
    'auth_sso_providers': '/config/auth/sso/providers',
    'postgrest_config': '/postgrest',
    'project': '',
}
VERCEL_SENSITIVE = ['EMAIL_PROVIDER', 'EMAIL_FROM', 'EMAIL_FROM_NAME', 'BREVO_API_KEY',
                    'RESEND_API_KEY', 'SUPABASE_SECRET_KEY', 'SUPABASE_JWT_SECRET']
AUTH_FAMILIES = {'templates': 'mailer_templates_', 'subjects': 'mailer_subjects_', 'sessions': 'sessions_',
                 'rate_limits': 'rate_limit_', 'mfa': 'mfa_', 'hooks': 'hook_', 'smtp': 'smtp_',
                 'external_providers': 'external_', 'security': 'security_', 'password': 'password_'}


def get(path, token):
    req = urllib.request.Request(API + path, method='GET', headers={
        'Authorization': 'Bearer ' + token, 'Accept': 'application/json', 'User-Agent': 'backup-readonly'})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        return e.code, None
    except (urllib.error.URLError, ValueError, OSError) as e:
        # No exception text: it can contain the token.
        return 'ERRORE_' + type(e).__name__, None


PLACEHOLDER_MARKERS = ('YOUR-', 'XXX', 'PLACEHOLDER', 'TODO', 'INSERISCI', 'VALORE', 'CHANGEME', '...', '\u2026')
MIN_SECRET_LENGTH = {'BREVO_API_KEY': 20, 'RESEND_API_KEY': 20, 'SUPABASE_SECRET_KEY': 20, 'SUPABASE_JWT_SECRET': 20}


def real_value(name, v):
    """True only for a plausible real value: no template dots or markers, and
    the format each variable needs. The value itself is never printed."""
    if not isinstance(v, str):
        return False
    v = v.strip()
    if not v or v.startswith('<') or any(m in v.upper() for m in PLACEHOLDER_MARKERS) or set(v) <= set('.\u2026 '):
        return False
    if name == 'EMAIL_PROVIDER':
        return v.lower() in ('brevo', 'resend')
    if name == 'EMAIL_FROM':
        return re.fullmatch(r'[^@\s]+@[^@\s]+\.[^@\s]+', v) is not None
    return len(v) >= MIN_SECRET_LENGTH.get(name, 1)


def bundle_status(raw):
    """Each of the 7 variables must hold the original value, a new recovery key
    {"valore": "...", "nuova_chiave_ripristino": true}, or an explicit
    {"non_configurato": true} attestation. Placeholders are not accepted."""
    if not raw:
        return 'MANCANTE', {k: 'MANCANTE' for k in VERCEL_SENSITIVE}, None
    try:
        bundle = json.loads(raw)
    except json.JSONDecodeError as e:
        # Only the parser's message and position: never the text around it.
        return ('JSON_NON_VALIDO: ' + e.msg + ' (riga ' + str(e.lineno) + ', colonna ' + str(e.colno) + ')',
                {k: 'MANCANTE' for k in VERCEL_SENSITIVE}, None)
    vercel = bundle.get('vercel_production') if isinstance(bundle, dict) else None
    vercel = vercel if isinstance(vercel, dict) else {}
    result = {}
    for k in VERCEL_SENSITIVE:
        v = vercel.get(k)
        if isinstance(v, dict) and v.get('non_configurato') is True:
            result[k] = 'ATTESTATO_NON_CONFIGURATO'
        elif isinstance(v, dict) and v.get('nuova_chiave_ripristino') is True and real_value(k, v.get('valore')):
            # A new provider key created for recovery: usable, but not the original Vercel value.
            result[k] = 'NUOVA_CHIAVE_RIPRISTINO'
        elif real_value(k, v):
            result[k] = 'VALORE_PRESENTE'
        else:
            result[k] = 'MANCANTE'
    # The selected provider's key cannot be attested as not configured.
    provider = vercel.get('EMAIL_PROVIDER') if isinstance(vercel.get('EMAIL_PROVIDER'), str) else ''
    needed = {'brevo': 'BREVO_API_KEY', 'resend': 'RESEND_API_KEY'}.get(provider.strip().lower())
    if needed and result[needed] == 'ATTESTATO_NON_CONFIGURATO':
        result[needed] = 'INCOERENTE_CON_EMAIL_PROVIDER'
    ok = all(s in ('VALORE_PRESENTE', 'NUOVA_CHIAVE_RIPRISTINO', 'ATTESTATO_NON_CONFIGURATO') for s in result.values())
    return ('COMPLETO' if ok else 'INCOMPLETO'), result, bundle


def main():
    os.umask(0o077)
    token = os.environ.get('SUPABASE_ACCESS_TOKEN', '').strip()
    report = {'date_utc': datetime.datetime.now(datetime.timezone.utc).isoformat(), 'project_ref': REF,
              'production_mutations': False, 'http_methods': ['GET'], 'endpoints': {}}
    members = {}
    if not token:
        print('AUTH_EXPORT=STOP_TOKEN_MISSING (secret BACKUP_SUPABASE_ACCESS_TOKEN)')
        report['auth_export'] = 'STOP_TOKEN_MISSING'
    elif token.startswith('{') or any(c.isspace() for c in token) or not re.fullmatch(r'sbp_[A-Za-z0-9_]+', token):
        # Shape check only; the value is never printed.
        kind = 'CONTIENE_JSON' if token.startswith('{') else 'FORMATO_NON_VALIDO'
        print('AUTH_EXPORT=STOP_TOKEN_' + kind + ' (secret BACKUP_SUPABASE_ACCESS_TOKEN)')
        report['auth_export'] = 'STOP_TOKEN_' + kind
    else:
        for name, path in {**REQUIRED, **OPTIONAL}.items():
            status, body = get(path, token)
            report['endpoints'][name] = status
            print('ENDPOINT_' + name.upper() + '=' + (('HTTP_' + str(status)) if isinstance(status, int) else status))
            if status == 200 and body is not None:
                members[name] = body
        missing = [n for n in REQUIRED if n not in members]
        report['auth_export'] = 'STOP_REQUIRED_ENDPOINT_' + ','.join(missing) if missing else 'PASS'
        if 'project' in members and members['project'].get('ref', REF) != REF:
            report['auth_export'] = 'STOP_PROJECT_IDENTITY_NOT_PROVEN'
        auth = members.get('auth_config') or {}
        report['auth_key_count'] = len(auth)
        report['auth_families'] = {f: sum(1 for k in auth if k.startswith(p)) for f, p in AUTH_FAMILIES.items()}
        keys = members.get('api_keys') or []
        report['api_keys'] = {'count': len(keys), 'secret_type_present': any(
            isinstance(k, dict) and k.get('type') == 'secret' and k.get('api_key') for k in keys)}
        report['legacy_jwt_secret_in_auth_config'] = bool(auth.get('jwt_secret'))
        print('AUTH_CONFIG_KEYS=' + str(len(auth)) + ';FAMILIES=' + json.dumps(report['auth_families'], sort_keys=True))
        print('API_KEYS=' + str(len(keys)) + ';SECRET_KEY_PRESENT=' + str(report['api_keys']['secret_type_present']).upper())

    state, per_var, bundle = bundle_status(os.environ.get('RECOVERY_CONFIG', ''))
    report['vercel_sensitive'] = {'bundle': state, 'variables': per_var}
    print('VERCEL_SENSITIVE_BUNDLE=' + state)
    for k, s in per_var.items():
        print('VERCEL_' + k + '=' + s)
    if bundle is not None:
        members['production_recovery_config_bundle'] = bundle

    if state.startswith('JSON_NON_VALIDO'):
        # Punctuation skeleton per line: any run of other characters becomes one 'x',
        # so neither values nor their lengths are shown; odd quotes show as '?'.
        def skeleton(line):
            out = re.sub(r'[^{}\[\]:,"\u201c\u201d\u2018\u2019\s]+', 'x', line.strip())
            return re.sub(r'\s+', ' ', re.sub('[\u201c\u201d\u2018\u2019]', '?', out))[:60]
        report['vercel_sensitive']['struttura_righe'] = [
            skeleton(l) for l in os.environ.get('RECOVERY_CONFIG', '').splitlines()]
    complete = report.get('auth_export') == 'PASS' and state == 'COMPLETO'
    report['status'] = 'PASS_CONFIG_COVERAGE' if complete else 'STOP'

    if members:
        buf = io.BytesIO()
        with tarfile.open(fileobj=buf, mode='w:gz') as tar:
            for name, body in {**members, 'report': report}.items():
                data = json.dumps(body, indent=2, sort_keys=True).encode()
                info = tarfile.TarInfo('production-backup/config/' + name + '.json')
                info.size, info.mode = len(data), 0o600
                tar.addfile(info, io.BytesIO(data))
        key, nonce = secrets.token_bytes(32), secrets.token_bytes(12)
        pub = serialization.load_pem_public_key(pathlib.Path('scripts/backup/recipient.pem').read_bytes())
        wrapped = pub.encrypt(key, padding.OAEP(mgf=padding.MGF1(hashes.SHA256()), algorithm=hashes.SHA256(), label=None))
        cipher = AESGCM(key).encrypt(nonce, buf.getvalue(), b'production-backup-v1')
        out = pathlib.Path(os.environ['RUNNER_TEMP']) / 'encrypted-config'
        out.mkdir(mode=0o700, exist_ok=True)
        stamp = datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%d')
        target = out / ('Backup_Production_' + stamp + '_Config_Auth_Vercel.enc')
        target.write_text(json.dumps({'format': 'production-backup-v1', 'key': base64.b64encode(wrapped).decode(),
                                      'nonce': base64.b64encode(nonce).decode(),
                                      'ciphertext': base64.b64encode(cipher).decode()}))
        print('ENCRYPTED_CONFIG_CREATED=YES;SHA256=' + hashlib.sha256(target.read_bytes()).hexdigest())

    summary = os.environ.get('GITHUB_STEP_SUMMARY')
    if summary:
        with open(summary, 'a') as f:
            f.write('```json\n' + json.dumps(report, indent=2, sort_keys=True) + '\n```\n')
    # Annotation with counts and statuses only (no values), readable from the check run.
    notice = {k: report.get(k) for k in ('auth_export', 'endpoints', 'auth_key_count', 'auth_families',
                                         'api_keys', 'legacy_jwt_secret_in_auth_config', 'vercel_sensitive', 'status')}
    print('::notice title=Config export ' + report['status'] + '::' + json.dumps(notice, sort_keys=True))
    print('FINAL=' + report['status'])
    raise SystemExit(0 if complete else 1)


if __name__ == '__main__':
    main()
