
'use client';
import React, { useEffect, useState } from 'react';
export default function OwnerDashboard() {
  const [stats, setStats] = useState<any>(null);
  useEffect(()=>{ async function load(){ const t = localStorage.getItem('ownerToken'); const r = await fetch('/api/owner/summary', { headers: { Authorization: `Bearer ${t}` } }); if(r.ok) setStats(await r.json()); } load(); }, []);
  return (<div className="grid md:grid-cols-3 gap-6"><div className="bg-white p-4 rounded shadow"><h3 className="font-semibold">Owner Dashboard</h3><pre>{JSON.stringify(stats,null,2)}</pre></div><div className="bg-white p-4 rounded shadow">Manage organisers, approvals, audit logs.</div><div className="bg-white p-4 rounded shadow">Quick actions.</div></div>);
}
