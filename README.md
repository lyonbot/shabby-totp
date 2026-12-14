# shabby-totp

Minimal TOTP (RFC 6238) HTTP service.

## Setup

```bash
npm install
cp config.example.yml config.yml   # edit apiKey and apps
npm start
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

## Web pages

- `/` (`index.html`) — add an app (paste a QR image or `otpauth://` URI), get a code, copy code snippets.
- `/codes.html` — **my codes**: a phone-friendly list of app ids kept in your browser's localStorage.
  Shows every code with a countdown and refreshes it when it rolls over; tap a code to copy it.
  Apps you create on `/` are added to the list automatically. Use "edit" to reorder or remove.

### Install on your phone (PWA)

The codes page is an installable app. It needs **HTTPS** (or `localhost`) for that.

- **iPhone (Safari):** open `https://your-host/codes.html` → Share → *Add to Home Screen*.
- **Android (Chrome):** open the same URL → ⋮ menu → *Install app* / *Add to Home screen*.

Then tap "key" once to enter your API key (stored only on that device).
The app shell works offline; codes always come from the server.

## API

All requests require `x-api-key` header matching `apiKey` in config.

### `GET /access/:appId`

Returns current TOTP code.

```json
{ "appId": "myapp", "desc": "My App", "code": "123456", "expiresIn": 17 }
```

### `POST /access/:appId`

Create or update an app. Body: `{ "secret": "BASE32...", "desc": "optional" }`

- `appId`: 1-64 chars of letters, digits, `.`, `_`, `-`.
- `secret`: all whitespace is removed (so `abcd efgh ijkl mnop` works), trailing `=` dropped,
  upper-cased, then checked: must be valid base32, at least 80 bits (16 chars), and able to produce a code.
  Invalid secrets get `400 { "error": "..." }` and nothing is saved.

```json
{ "appId": "myapp", "desc": "My App", "code": "654321", "expiresIn": 17 }
```

The app is written to `config.yml` (atomically; comments in the file are not kept).

Errors are always JSON: `{ "error": "..." }`.
