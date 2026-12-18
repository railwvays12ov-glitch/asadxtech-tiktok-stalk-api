const { profile } = require('../lib/tiktok');
const { checkKey, send } = require('../lib/http');

// GET /api/profile?username=<tiktok username, @handle, or profile link>
module.exports = async (req, res) => {
  if (!checkKey(req, res)) return;
  send(res, await profile(req.query.username || ''), 300);
};
