// GET /api/health -> API zinda hai ya nahi (key nahi chahiye)
module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.status(200).json({
    ok: true,
    developer: 'Asad Rajar',
    service: 'tiktok-stalk-api',
    endpoints: ['/api/profile?username='],
    apiKeySet: !!String(process.env.API_KEY || '').trim(),
  });
};
