# shabby-totp

Minimal TOTP (RFC 6238) HTTP service.

## Setup

```bash
npm install
cp config.yml.example config.yml   # edit apiKey and apps
npm run dev
```

## Config (`config.yml`)

```yaml
apiKey: "your-secret-key"
listen:
  port: 3000          # default 3000
  host: "127.0.0.1"   # optional, default 0.0.0.0
  # sockfile: "/tmp/totp.sock"  # use Unix socket instead of TCP

apps:
  myapp:
    secret: "BASE32SECRET"
    desc: "My Application"
```

## API

All requests require `x-api-key` header matching `apiKey` in config.

### `GET /access/:appId`

Returns current TOTP code.

```json
{ "appId": "myapp", "code": "123456", "expiresIn": 17 }
```

### `POST /access/:appId`

Create or update an app. Body: `{ "secret": "BASE32...", "desc": "optional" }`

```json
{ "appId": "myapp", "desc": "My App", "code": "654321", "createdAt": "..." }
```

App is written to both `data.db` (SQLite) and `config.yml`.

## Storage

- `config.yml` — static config + apps (editable by hand)
- `data.db` — SQLite, apps created via POST API (DB takes precedence on lookup)
