// TikTok profile lookup — direct tiktok.com profile page parsing.
// No third-party API: fetch https://www.tiktok.com/@<username> with a
// browser user-agent and read the embedded JSON state
// (__UNIVERSAL_DATA_FOR_REHYDRATION__, SIGI_STATE as older-format fallback).
// Same approach as tiktokStalk() in ASAD-HELL-MD lib/apis.js, reimplemented
// with native fetch (no dependencies).

const UA = 'Mozilla/5.0 (Linux; Android 12) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36';

// Accept a plain username, an @handle, or a profile link
// (https://www.tiktok.com/@user, optionally with extra path/query).
// Returns the lowercase username, or null when the input is not usable.
function parseUsername(input) {
  const s = String(input || '').trim();
  if (!s) return null;
  let name = s;
  if (/tiktok\.com/i.test(s)) {
    const m = s.match(/(?:https?:\/\/)?(?:www\.|m\.)?tiktok\.com\/@([A-Za-z0-9._]+)/i);
    if (!m) return null;
    name = m[1];
  }
  name = name.replace(/^@/, '').toLowerCase();
  return /^[a-z0-9._]{1,40}$/.test(name) ? name : null;
}

const num = (v) => (v == null || v === '' ? 0 : (isNaN(Number(v)) ? v : Number(v)));

function norm(user, stats) {
  if (!user || !(user.uniqueId || user.unique_id)) return null;
  const username = user.uniqueId || user.unique_id;
  return {
    username,
    nickname: user.nickname || '',
    avatar: user.avatarLarger || user.avatarMedium || user.avatarThumb || user.avatar || '',
    bio: user.signature || user.bio || '',
    verified: !!user.verified,
    private: !!(user.privateAccount || user.secret || user.private),
    followers: num(stats && (stats.followerCount ?? stats.followers)),
    following: num(stats && (stats.followingCount ?? stats.following)),
    likes: num(stats && (stats.heartCount ?? stats.heart ?? stats.likes)),
    videos: num(stats && (stats.videoCount ?? stats.videos)),
    url: `https://www.tiktok.com/@${username}`,
  };
}

const fail = (status, code, message) => ({ ok: false, status, error: { code, message } });

// Returns { ok: true, result } or { ok: false, status, error: { code, message } }.
// Error codes: bad_username (400), not_found (404), blocked (502), upstream_error (502).
async function profile(input) {
  const username = parseUsername(input);
  if (!username) {
    return fail(400, 'bad_username', 'Give a TikTok username, @handle, or profile link in ?username=');
  }

  let res;
  try {
    res = await fetch(`https://www.tiktok.com/@${encodeURIComponent(username)}`, {
      headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' },
      redirect: 'follow',
      signal: AbortSignal.timeout(20000),
    });
  } catch (e) {
    return fail(502, 'upstream_error', `Could not reach TikTok: ${e.message}`);
  }

  if (res.status === 404) return fail(404, 'not_found', `TikTok user @${username} not found`);
  if (res.status === 403 || res.status === 429) {
    return fail(502, 'blocked', 'TikTok blocked the request, try again later');
  }
  if (!res.ok) return fail(502, 'upstream_error', `TikTok answered HTTP ${res.status}`);

  const html = await res.text();

  // Current page format.
  let m = html.match(/<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/);
  if (m) {
    try {
      const j = JSON.parse(m[1]);
      const detail = j && j.__DEFAULT_SCOPE__ && j.__DEFAULT_SCOPE__['webapp.user-detail'];
      const ui = detail && detail.userInfo;
      const out = ui ? norm(ui.user, ui.statsV2 || ui.stats) : null;
      if (out) return { ok: true, result: out };
      // TikTok embeds statusCode 10221 when the account does not exist.
      if (detail && Number(detail.statusCode) === 10221) {
        return fail(404, 'not_found', `TikTok user @${username} not found`);
      }
    } catch (_) { /* fall through to the older format */ }
  }

  // Older page format.
  m = html.match(/<script id="SIGI_STATE"[^>]*>([\s\S]*?)<\/script>/);
  if (m) {
    try {
      const j = JSON.parse(m[1]);
      const users = (j.UserModule && j.UserModule.users) || {};
      const stats = (j.UserModule && j.UserModule.stats) || {};
      const key = Object.keys(users).find((k) => k.toLowerCase() === username) || Object.keys(users)[0];
      if (key) {
        const out = norm(users[key], stats[key]);
        if (out) return { ok: true, result: out };
      }
    } catch (_) { /* fall through */ }
  }

  // Page loaded but carried no profile data: TikTok served a challenge /
  // login wall instead of the profile.
  return fail(502, 'blocked', 'TikTok did not return profile data, try again later');
}

module.exports = { profile, parseUsername };
