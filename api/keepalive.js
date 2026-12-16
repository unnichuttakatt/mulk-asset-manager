// Daily keep-alive: runs one small read on the database so the free Supabase
// project is never paused for inactivity. Called by the Vercel cron in vercel.json.
// Uses the same public settings as /api/config; Row Level Security still applies.
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const url = process.env.SUPABASE_URL || '';
  const key = process.env.SUPABASE_ANON_KEY || '';
  if (!url || !key) return res.status(500).json({ ok: false, error: 'Supabase settings missing' });
  const headers = { apikey: key };
  if (key.startsWith('eyJ')) headers.Authorization = `Bearer ${key}`; // older JWT-style anon keys
  try {
    // agent_state is a read-only lookup the public key may call; a dummy token just returns "unknown".
    let r = await fetch(`${url}/rest/v1/rpc/agent_state`, {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_token: 'keepalive' }),
    });
    if (!r.ok) r = await fetch(`${url}/rest/v1/assets?select=id&limit=1`, { headers });
    res.status(r.ok ? 200 : 502).json({ ok: r.ok, status: r.status, at: new Date().toISOString() });
  } catch (e) {
    res.status(502).json({ ok: false, error: String((e && e.message) || e) });
  }
};
