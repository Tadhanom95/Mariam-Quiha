(async function(){
  const base = 'http://localhost:3000';
  const log = (...a)=>console.log(...a);
  try{
    log('\nGET / -> first 12 chars');
    let r = await fetch(base+'/'); let t = await r.text(); log(t.slice(0,200));

    r = await fetch(base+'/api/members'); log('\n/api/members ->', await r.text());
    r = await fetch(base+'/api/pending'); log('\n/api/pending ->', await r.text());

    log('\nPOST /api/join ->');
    r = await fetch(base+'/api/join',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({firstName:'Smoke',lastName:'Tester',phone:'000',plan:'monthly',feePaid:'no'})});
    const j = await r.json(); log(j);

    r = await fetch(base+'/api/pending'); const pending = await r.json(); log('\n/api/pending (after join) ->', pending);

    if (Array.isArray(pending) && pending.length>0){
      const id = pending[0].id;
      log('\nAttempting admin auth with wrong password (expect 401)');
      r = await fetch(base+'/api/auth',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({adminPass:'wrong'})}); log('status', r.status, await r.text());

      log('Attempting admin auth with default password (expect success)');
      r = await fetch(base+'/api/auth',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({adminPass:process.env.ADMIN_PASS||'DekiQuiha2025'})}); const auth = await r.json(); log('auth ->', auth);

      if (auth.success){
        // fetch with cookie isn't trivial here without cookie jar; try approve using adminPass in body as fallback
        log('Approve using adminPass in body (fallback)');
        r = await fetch(base+'/api/approve',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({id, adminPass: process.env.ADMIN_PASS||'DekiQuiha2025'})}); log('approve ->', await r.json());
        r = await fetch(base+'/api/members'); log('\n/api/members (after approve) ->', await r.json());
      }
    }
  }catch(e){ console.error(e); process.exitCode=2 }
})();
