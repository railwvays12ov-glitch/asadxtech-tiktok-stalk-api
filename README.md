# TikTok Stalk API (ASDxTECH)

TikTok profile lookup. Hosted on Vercel, usable from the bot and anywhere else.

## Endpoints

All endpoints except health need the API key, as header `x-api-key: YOUR_KEY` or query `?key=YOUR_KEY`.

- `GET /api/health` — service status, whether the API key is set (no key needed)
- `GET /api/profile?username=<username>&key=YOUR_KEY` — profile: username, nickname, avatar, bio, verified, private, followers, following, likes, videos, url

The `username` parameter accepts a plain username (`tiktok`), an @handle (`@tiktok`), or a profile link (`https://www.tiktok.com/@tiktok`).

Example:

```
GET /api/profile?username=@tiktok&key=YOUR_KEY
```

Response:

```json
{
  "developer": "Asad Rajar",
  "ok": true,
  "result": {
    "username": "tiktok",
    "nickname": "TikTok",
    "avatar": "https://...",
    "bio": "...",
    "verified": true,
    "private": false,
    "followers": 98014061,
    "following": 2,
    "likes": 472854000,
    "videos": 1525,
    "url": "https://www.tiktok.com/@tiktok"
  }
}
```

Errors come back as `{ "developer": "Asad Rajar", "ok": false, "error": { "code": "...", "message": "..." } }` with codes: `unauthorized` (401, bad/missing key), `bad_username` (400), `not_found` (404), `blocked` (502, TikTok refused the request — retry later), `upstream_error` (502).

Parameter-based API like the Instastalk and YouTube APIs. The home page only lists the endpoints and parameters.

## Environment variables (Vercel project settings)

- `API_KEY` — any long random text you choose, 25 or more characters. The bot and your other projects send this key.

After adding or changing environment variables, redeploy the project.

## Notes

- Profile data is read directly from the public TikTok profile page — no third-party API in between.
- Stats are cached for 5 minutes at the edge.
