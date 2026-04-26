/**
 * AOP DREAM TENSOR (aop-dreams.js)
 * Protocol: //8128// MIGRATION (Drinfeld Twist)
 * Subsystem Entanglement: Δ → JΔJ⁻¹
 * 
 * Usage: <div data-aop-dream="lorenz" style="position: relative; width: 100vw; height: 100vh;"></div>
 */

const AOP_DREAMS = (function() {

    // --- WAVE 2 TELEMETRY LAYER ---
    // Architecture: Path B (static JSONL mirror). Polls /dreams/data/ snapshots.
    // Offline-graceful: fetch failure → delta = 0, physics falls back to static behaviour.

    const BASE = '/dreams/data';
    const POLL_MS = 7000; // 7s — minimum 5s per spec

    // Shared telemetry state (written by pollers, read by engine frames)
    const TEL = {
        errors:   { rowCount: 0, delta: 0, status: 'pending' },
        routing:  { rowCount: 0, delta: 0, modes: [], status: 'pending' },
        mail:     { rowCount: 0, delta: 0, lastRows: [], status: 'pending' },
        burn:     { sat: 0, unsat: 0, autotomy: 0, status: 'pending' },
        graveyard:{ count: 0, status: 'pending' }
    };

    // Abortable fetch with 3s timeout
    async function fetchText(url) {
        const ctrl = new AbortController();
        const tid = setTimeout(() => ctrl.abort(), 3000);
        try {
            const r = await fetch(url, { signal: ctrl.signal });
            clearTimeout(tid);
            if (!r.ok) throw new Error(`HTTP ${r.status}`);
            return await r.text();
        } catch(e) {
            clearTimeout(tid);
            throw e;
        }
    }

    function parseJSONL(text) {
        return text.split('\n').filter(l => l.trim()).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
    }

    // Poller: aop-errors.jsonl → errors + graveyard
    async function pollErrors() {
        try {
            const text = await fetchText(`${BASE}/aop-errors.jsonl`);
            const lines = text.split('\n').filter(l => l.trim());
            const delta = Math.max(0, lines.length - TEL.errors.rowCount);
            TEL.errors.rowCount = lines.length;
            TEL.errors.delta = delta;
            TEL.errors.status = 'ok';
        } catch { TEL.errors.delta = 0; TEL.errors.status = 'error'; }

        try {
            const ct = await fetchText(`${BASE}/graveyard-count.txt`);
            TEL.graveyard.count = parseInt(ct.trim(), 10) || 0;
            TEL.graveyard.status = 'ok';
        } catch { TEL.graveyard.status = 'error'; }
    }

    // Poller: aop-meta-routing.jsonl → MODE transitions (drinfeld twists)
    async function pollRouting() {
        try {
            const text = await fetchText(`${BASE}/aop-meta-routing.jsonl`);
            const rows = parseJSONL(text);
            const delta = Math.max(0, rows.length - TEL.routing.rowCount);
            TEL.routing.rowCount = rows.length;
            TEL.routing.delta = delta;
            // Collect recent MODE values for hue encoding
            TEL.routing.modes = rows.slice(-10).map(r => r.mode || r.modes || '').flat();
            TEL.routing.status = 'ok';
        } catch { TEL.routing.delta = 0; TEL.routing.status = 'error'; }
    }

    // Poller: routing-log.jsonl → mail messages (mobius_flow)
    async function pollMail() {
        try {
            const text = await fetchText(`${BASE}/routing-log.jsonl`);
            const rows = parseJSONL(text);
            const delta = Math.max(0, rows.length - TEL.mail.rowCount);
            TEL.mail.rowCount = rows.length;
            TEL.mail.delta = delta;
            TEL.mail.lastRows = rows.slice(-delta || -5);
            TEL.mail.status = 'ok';
        } catch { TEL.mail.delta = 0; TEL.mail.status = 'error'; }
    }

    // Poller: burn-ledger-latest.jsonl → SAT/UNSAT/AUTOTOMY counts (z3_gate)
    async function pollBurn() {
        try {
            const text = await fetchText(`${BASE}/burn-ledger-latest.jsonl`);
            const rows = parseJSONL(text);
            TEL.burn.sat      = rows.filter(r => r.gate === 'Z3_SAT → PROCEED' || r.action === 'Z3_SAT').length;
            TEL.burn.unsat    = rows.filter(r => r.gate === 'Z3_UNSAT' || r.action === 'Z3_UNSAT').length;
            TEL.burn.autotomy = rows.filter(r => r.action === 'AUTOTOMY' || r.reason_code === 'AUTOTOMY').length;
            TEL.burn.status = 'ok';
        } catch { TEL.burn.status = 'error'; }
    }

    // Start all pollers on a staggered interval
    function startPollers() {
        pollErrors();   pollRouting();  pollMail();  pollBurn();
        setInterval(pollErrors,   POLL_MS);
        setInterval(pollRouting,  POLL_MS + 500);
        setInterval(pollMail,     POLL_MS + 1000);
        setInterval(pollBurn,     POLL_MS + 1500);
    }

    // Live-indicator badge factory — injected into each standalone page
    function injectBadge(statusFn) {
        const badge = document.createElement('div');
        badge.id = 'aop-live-badge';
        badge.style.cssText = [
            'position:fixed', 'top:24px', 'right:80px', 'z-index:20',
            'display:flex', 'align-items:center', 'gap:6px',
            'font-family:monospace', 'font-size:10px',
            'color:rgba(255,255,255,0.4)', 'letter-spacing:1px',
            'pointer-events:all', 'cursor:default'
        ].join(';');
        const dot = document.createElement('span');
        dot.style.cssText = 'width:6px;height:6px;border-radius:50%;background:#888;display:inline-block;transition:background 0.4s';
        const label = document.createElement('span');
        label.textContent = 'LIVE';
        badge.appendChild(dot);
        badge.appendChild(label);
        badge.title = 'Telemetry: initializing…';
        document.body.appendChild(badge);

        // Pulse animation via keyframes (injected once)
        if (!document.getElementById('aop-badge-style')) {
            const s = document.createElement('style');
            s.id = 'aop-badge-style';
            s.textContent = '@keyframes aop-pulse{0%,100%{opacity:1}50%{opacity:0.3}}';
            document.head.appendChild(s);
        }

        setInterval(() => {
            const { ok, rowCount, ts } = statusFn();
            if (ok === null) {
                dot.style.background = '#888';
                dot.style.animation = '';
                badge.title = 'Telemetry: no data yet';
            } else if (ok) {
                dot.style.background = '#00D4FF';
                dot.style.animation = 'aop-pulse 2s ease-in-out infinite';
                badge.title = `Telemetry OK · ${rowCount} rows · ${ts}`;
            } else {
                dot.style.background = '#FF8800';
                dot.style.animation = '';
                badge.title = `Telemetry: fetch failed · ${ts}`;
            }
        }, 3000);
    }

    // --- PHYSICS ENGINES (THE MATRIX) ---
    
    const ENGINES = {
        
        "resonance": function(ctx, w, h) {
            let particles = Array.from({length: 150}, () => ({
                x: Math.random() * w, y: Math.random() * h,
                vx: (Math.random() - 0.5)*2, vy: (Math.random() - 0.5)*2,
                hue: Math.random() * 60 + 10
            }));
            return function frame() {
                ctx.fillStyle = 'rgba(3, 3, 3, 0.1)';
                ctx.fillRect(0, 0, w, h);
                for(let i=0; i<particles.length; i++) {
                    let p = particles[i];
                    p.vx += (Math.random()-0.5)*0.1 + (w/2 - p.x)*0.0001;
                    p.vy += (Math.random()-0.5)*0.1 + (h/2 - p.y)*0.0001;
                    p.x += p.vx; p.y += p.vy;
                    if(p.x<0||p.x>w) p.vx*=-1; if(p.y<0||p.y>h) p.vy*=-1;
                    ctx.beginPath(); ctx.arc(p.x, p.y, 1.5, 0, 6.28);
                    ctx.fillStyle = `hsla(${p.hue}, 100%, 60%, 0.6)`; ctx.fill();
                    for(let j=i+1; j<particles.length; j++) {
                        let p2 = particles[j];
                        let dist = (p.x-p2.x)**2 + (p.y-p2.y)**2;
                        if(dist < 15000) {
                            ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p2.x, p2.y);
                            ctx.strokeStyle = `rgba(255, 136, 0, ${1 - dist/15000})`;
                            ctx.lineWidth = 0.5; ctx.stroke();
                        }
                    }
                }
            };
        },

        "lorenz": function(ctx, w, h) {
            let particles = Array.from({length: 4000}, () => ({
                x: 0.1+(Math.random()-0.5)*0.1, y: 0.1+(Math.random()-0.5)*0.1, z: 0.1+(Math.random()-0.5)*0.1,
                c: `hsla(${Math.random()*60+180}, 100%, 60%, 0.5)`
            }));
            const dt = 0.005;
            let time = 0;
            return function frame() {
                ctx.fillStyle = 'rgba(0,0,0,0.04)'; ctx.fillRect(0, 0, w, h);
                time += 0.0005; const cosT = Math.cos(time), sinT = Math.sin(time);
                const scale = Math.min(w, h) / 60;
                for(let step=0; step<3; step++) {
                    for(let p of particles) {
                        p.x += 10.0 * (p.y - p.x) * dt;
                        p.y += (p.x * (28.0 - p.z) - p.y) * dt;
                        p.z += (p.x * p.y - (8.0/3.0) * p.z) * dt;
                    }
                }
                for(let p of particles) {
                    let rx = p.x * cosT - p.y * sinT;
                    let sx = w/2 + rx * scale;
                    let sy = h/2 - p.z * scale + (25 * scale);
                    ctx.fillStyle = p.c; ctx.fillRect(sx, sy, 1, 1);
                }
            };
        },

        "glass": function(ctx, w, h) {
            let temp = 1.0;
            let p = Array.from({length: 500}, () => ({
                x: Math.random()*w, y: Math.random()*h, vx: (Math.random()-0.5)*20, vy: (Math.random()-0.5)*20,
                l: false, gx: 0, gy: 0
            }));
            return function frame() {
                if(temp>0) temp = Math.max(0, temp - 0.002);
                if(temp <= 0.05 && Math.random() < 0.01) temp += 0.4; // Fracture
                
                ctx.fillStyle = 'rgba(1, 3, 5, 0.2)'; ctx.fillRect(0, 0, w, h);
                let r = temp>0.5 ? 255 : (temp>0.1 ? 255 : 100);
                let g = temp>0.5 ? 100 : (temp>0.1 ? 200 : 200);
                let b = temp>0.5 ? 100 : (temp>0.1 ? 100 : 255);

                for(let i of p) {
                    if(temp > 0.1) {
                        i.l = false; i.vx += (Math.random()-0.5)*temp*5; i.vy += (Math.random()-0.5)*temp*5;
                        i.vx *= 0.95; i.vy *= 0.95;
                    } else {
                        if(!i.l) { i.gx = Math.round(i.x/30)*30; i.gy = Math.round(i.y/30)*30; i.l = true; }
                        i.vx += (i.gx - i.x)*0.1; i.vy += (i.gy - i.y)*0.1;
                        i.vx *= 0.7; i.vy *= 0.7;
                    }
                    i.x += i.vx; i.y += i.vy;
                    if(i.x<0||i.x>w) i.vx*=-1; if(i.y<0||i.y>h) i.vy*=-1;
                    ctx.fillStyle = `rgba(${r},${g},${b},0.8)`; ctx.fillRect(i.x-1, i.y-1, 2, 2);
                }

                if(temp < 0.3) {
                    ctx.beginPath(); ctx.lineWidth = 1; ctx.strokeStyle = `rgba(${r},${g},${b},${0.5-temp})`;
                    for(let i=0; i<p.length; i++) {
                        if(!p[i].l) continue;
                        for(let j=i+1; j<p.length; j++) {
                            if(!p[j].l) continue;
                            if((p[i].x-p[j].x)**2 + (p[i].y-p[j].y)**2 < 2025) {
                                ctx.moveTo(p[i].x, p[i].y); ctx.lineTo(p[j].x, p[j].y);
                            }
                        }
                    }
                    ctx.stroke();
                }
            };
        },

        "drinfeld": function(ctx, w, h) {
            // //8128// MIGRATION — coproduct twist Δ → JΔJ⁻¹
            let clusterA = Array.from({length: 40}, () => ({
                x: w * 0.3 + (Math.random() - 0.5) * 120,
                y: h * 0.5 + (Math.random() - 0.5) * 120,
                vx: (Math.random() - 0.5) * 0.8, vy: (Math.random() - 0.5) * 0.8,
                cluster: 'A'
            }));
            let clusterB = Array.from({length: 40}, () => ({
                x: w * 0.7 + (Math.random() - 0.5) * 120,
                y: h * 0.5 + (Math.random() - 0.5) * 120,
                vx: (Math.random() - 0.5) * 0.8, vy: (Math.random() - 0.5) * 0.8,
                cluster: 'B'
            }));
            let particles = [...clusterA, ...clusterB];
            // Springs: array of [i, j] index pairs
            function buildSprings(pts, k) {
                let springs = [];
                for (let i = 0; i < pts.length; i++) {
                    let dists = pts.map((p, j) => ({ j, d: (p.x - pts[i].x) ** 2 + (p.y - pts[i].y) ** 2 }))
                        .filter(e => e.j !== i).sort((a, b) => a.d - b.d);
                    for (let n = 0; n < k; n++) springs.push([i, dists[n].j]);
                }
                return springs;
            }
            let springsA = buildSprings(clusterA, 3).map(([a, b]) => [a, b]);
            let springsB = buildSprings(clusterB, 3).map(([a, b]) => [a + 40, b + 40]);
            let springs = [...springsA, ...springsB];
            let flashTimer = 0, twistTimer = 0;

            // Telemetry: consume MODE delta as twist events
            let telTwistPending = 0;
            setInterval(() => { telTwistPending += TEL.routing.delta; }, POLL_MS);

            return function frame() {
                ctx.fillStyle = 'rgba(3,3,3,0.15)'; ctx.fillRect(0, 0, w, h);
                twistTimer++;
                // Telemetry-driven twist: each new MODE row fires one twist
                if (telTwistPending > 0) { telTwistPending--; twistTimer = 999; }
                // Static fallback twist every ~360 frames (~6s at 60fps)
                if (twistTimer > 360) {
                    twistTimer = 0; flashTimer = 20;
                    // Rewire: swap half of A's cross-links with B's
                    let crossAB = [];
                    for (let i = 0; i < 40; i++) crossAB.push([i, 40 + Math.floor(Math.random() * 40)]);
                    springs = [...springsA, ...springsB, ...crossAB.slice(0, 20)];
                }
                // Draw springs
                for (let [i, j] of springs) {
                    let p1 = particles[i], p2 = particles[j];
                    let hue = flashTimer > 0 ? (flashTimer % 2 === 0 ? 30 : 190) : 30;
                    ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y);
                    ctx.strokeStyle = `hsla(${hue}, 100%, 60%, 0.25)`; ctx.lineWidth = 0.8; ctx.stroke();
                }
                if (flashTimer > 0) flashTimer--;
                // Update particles with spring forces + soft cluster gravity
                for (let p of particles) {
                    let cx = p.cluster === 'A' ? w * 0.3 : w * 0.7;
                    p.vx += (cx - p.x) * 0.0003;
                    p.vy += (h * 0.5 - p.y) * 0.0003;
                    p.vx += (Math.random() - 0.5) * 0.1;
                    p.vy += (Math.random() - 0.5) * 0.1;
                    p.vx *= 0.96; p.vy *= 0.96;
                    p.x += p.vx; p.y += p.vy;
                    if (p.x < 0 || p.x > w) p.vx *= -1;
                    if (p.y < 0 || p.y > h) p.vy *= -1;
                    let col = p.cluster === 'A' ? '255,136,0' : '0,212,255';
                    ctx.beginPath(); ctx.arc(p.x, p.y, 2.5, 0, 6.28);
                    ctx.fillStyle = `rgba(${col},0.9)`; ctx.fill();
                }
            };
        },

        "autotomy": function(ctx, w, h) {
            // A11 — shed-under-load axiom
            const SEG_COUNT = 30;
            let segs = Array.from({length: SEG_COUNT}, (_, i) => ({
                x: w * 0.1 + i * 18, y: h * 0.5,
                stress: 0, detached: false, alpha: 1.0,
                vx: 0, vy: 0
            }));
            let time = 0;
            let regenTimer = 0;
            // Telemetry: error rows → force segment detachment
            let telShedPending = 0;
            setInterval(() => { telShedPending += TEL.errors.delta; }, POLL_MS);

            return function frame() {
                ctx.fillStyle = 'rgba(3,3,3,0.18)'; ctx.fillRect(0, 0, w, h);
                time += 0.02;
                regenTimer++;
                // Consume telemetry shed events — force-detach next undetached segment
                if (telShedPending > 0) {
                    telShedPending--;
                    let target = segs.find(s => !s.detached && s !== segs[0]);
                    if (target) {
                        target.detached = true;
                        target.stress = 30;
                        target.vx = (Math.random()-0.5)*4;
                        target.vy = (Math.random()-0.5)*4;
                    }
                }

                // Move head sinusoidally
                let head = segs[0];
                if (!head.detached) {
                    head.x += 1.2;
                    if (head.x > w + 20) head.x = -20;
                    head.y = h * 0.5 + Math.sin(time * 1.5) * 80;
                }

                // Chain following
                for (let i = 1; i < segs.length; i++) {
                    if (segs[i].detached) continue;
                    let prev = segs[i - 1];
                    let dx = prev.x - segs[i].x, dy = prev.y - segs[i].y;
                    segs[i].x += dx * 0.25;
                    segs[i].y += dy * 0.25;
                    // Compute curvature stress
                    if (i > 1 && !segs[i-2].detached) {
                        let ddx = segs[i-2].x - 2*prev.x + segs[i].x;
                        let ddy = segs[i-2].y - 2*prev.y + segs[i].y;
                        segs[i].stress += Math.sqrt(ddx*ddx + ddy*ddy) * 0.1;
                    }
                    // Detach if over threshold
                    if (segs[i].stress > 25 && Math.random() < 0.05) {
                        segs[i].detached = true;
                        segs[i].vx = (Math.random() - 0.5) * 3;
                        segs[i].vy = (Math.random() - 0.5) * 3;
                    }
                }

                // Update detached floating segments
                for (let s of segs) {
                    if (!s.detached) continue;
                    s.x += s.vx; s.y += s.vy;
                    s.alpha = Math.max(0, s.alpha - 0.005);
                }

                // Regrow tail every ~180 frames
                if (regenTimer > 180) {
                    regenTimer = 0;
                    let lastAttached = segs.findIndex(s => s.detached);
                    if (lastAttached > 0) {
                        segs[lastAttached].detached = false;
                        segs[lastAttached].stress = 0;
                        segs[lastAttached].alpha = 1.0;
                        segs[lastAttached].vx = 0; segs[lastAttached].vy = 0;
                    }
                }

                // Draw chain
                let prev = null;
                for (let s of segs) {
                    if (s.detached) {
                        ctx.beginPath(); ctx.arc(s.x, s.y, 6, 0, 6.28);
                        ctx.fillStyle = `rgba(255,136,0,${s.alpha * 0.7})`; ctx.fill();
                        continue;
                    }
                    ctx.beginPath(); ctx.arc(s.x, s.y, 6, 0, 6.28);
                    let stressRatio = Math.min(s.stress / 25, 1);
                    let r = Math.round(0 + stressRatio * 255);
                    let g = Math.round(255 - stressRatio * 255);
                    ctx.fillStyle = `rgba(${r},${g},136,0.9)`; ctx.fill();
                    if (prev && !prev.detached) {
                        ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(s.x, s.y);
                        ctx.strokeStyle = 'rgba(0,255,136,0.4)'; ctx.lineWidth = 2; ctx.stroke();
                    }
                    prev = s;
                }
            };
        },

        "mobius_flow": function(ctx, w, h) {
            // SLL brand mark — Möbius strip parametric
            const N = 120;
            let particles = Array.from({length: N}, (_, i) => ({
                u: (i / N) * Math.PI * 2,
                v: (Math.random() - 0.5) * 2,
                hue: Math.random() * 60 + 160,
                speed: 0.008 + Math.random() * 0.006
            }));
            const scale = Math.min(w, h) * 0.32;
            // Telemetry: each new mail message injects a particle with sender-encoded hue
            const SENDER_HUES = { claude: 190, gemini: 120, gpt: 280, sll: 30 };
            let telMailQueue = [];
            setInterval(() => {
                if (TEL.mail.delta > 0 && TEL.mail.lastRows.length) {
                    for (let row of TEL.mail.lastRows) {
                        let h = SENDER_HUES[row.from] || (Math.abs(String(row.from||'').charCodeAt(0) * 37) % 360);
                        telMailQueue.push(h);
                    }
                }
            }, POLL_MS);

            return function frame() {
                ctx.fillStyle = 'rgba(3,3,3,0.12)'; ctx.fillRect(0, 0, w, h);
                // Inject telemetry particle hue into next traversing particle
                if (telMailQueue.length > 0) {
                    let hue = telMailQueue.shift();
                    particles[Math.floor(Math.random() * particles.length)].hue = hue;
                }
                for (let p of particles) {
                    p.u += p.speed;
                    // Hue invert on full loop crossing 2π
                    if (p.u >= Math.PI * 2) {
                        p.u -= Math.PI * 2;
                        p.hue = (p.hue + 180) % 360;
                        p.v = (Math.random() - 0.5) * 2;
                    }
                    // Parametric Möbius strip → 2D projection
                    let u = p.u, v = p.v;
                    let px = (1 + 0.5 * v * Math.cos(u / 2)) * Math.cos(u);
                    let py = (1 + 0.5 * v * Math.cos(u / 2)) * Math.sin(u);
                    let sx = w / 2 + px * scale;
                    let sy = h / 2 + py * scale;
                    let size = 2.5 + 1.5 * Math.cos(u / 2);
                    ctx.beginPath(); ctx.arc(sx, sy, size, 0, 6.28);
                    ctx.fillStyle = `hsla(${p.hue},100%,65%,0.8)`; ctx.fill();
                }
            };
        },

        "z3_gate": function(ctx, w, h) {
            // Z3 SAT/UNSAT — Hard Glass kernel
            // 8 variable nodes in 3x3 minus center
            let positions = [];
            let cols3 = [w*0.25, w*0.5, w*0.75];
            let rows3 = [h*0.25, h*0.5, h*0.75];
            for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
                if (r === 1 && c === 1) continue;
                positions.push({x: cols3[c], y: rows3[r], val: Math.random() < 0.5});
            }
            // 3 clause rings (subsets of variable indices)
            let clauses = [
                [0,1,2], [3,4,5], [6,7,0]
            ];
            let orbitals = []; // stable particles
            let attempts = []; // trial particles
            let clauseTimer = 0;
            // Telemetry: SAT/UNSAT ratio from burn ledger; AUTOTOMY → graveyard pulse
            let telGraveyardPulse = 0;
            setInterval(() => {
                if (TEL.burn.autotomy > 0) telGraveyardPulse = 30;
            }, POLL_MS);

            function checkSAT(assignment, clause) {
                // Clause satisfied if at least one literal is true
                return clause.some(i => assignment[i]);
            }

            return function frame() {
                ctx.fillStyle = 'rgba(3,3,3,0.15)'; ctx.fillRect(0, 0, w, h);
                clauseTimer++;

                // Draw clause rings
                for (let [ci, clause] of clauses.entries()) {
                    ctx.beginPath();
                    ctx.moveTo(positions[clause[0]].x, positions[clause[0]].y);
                    for (let idx of clause.slice(1)) ctx.lineTo(positions[idx].x, positions[idx].y);
                    ctx.closePath();
                    ctx.strokeStyle = 'rgba(180,180,255,0.18)'; ctx.lineWidth = 1.5; ctx.stroke();
                }

                // Draw variable nodes
                for (let [i, pos] of positions.entries()) {
                    ctx.beginPath(); ctx.arc(pos.x, pos.y, 12, 0, 6.28);
                    ctx.fillStyle = pos.val ? 'rgba(0,255,136,0.3)' : 'rgba(255,136,0,0.2)';
                    ctx.fill();
                    ctx.strokeStyle = pos.val ? '#00FF88' : '#FF8800';
                    ctx.lineWidth = 1.5; ctx.stroke();
                    ctx.fillStyle = '#fff'; ctx.font = '10px monospace';
                    ctx.fillText(`x${i}`, pos.x - 8, pos.y + 4);
                }

                // Graveyard pulse from AUTOTOMY rows
                if (telGraveyardPulse > 0) {
                    telGraveyardPulse--;
                    ctx.fillStyle = `rgba(255,136,0,${telGraveyardPulse/30*0.3})`;
                    ctx.fillRect(0, h*0.88, w, h*0.12);
                }

                // Spawn attempt particle periodically, SAT bias from burn ledger
                if (clauseTimer % 40 === 0) {
                    let total = TEL.burn.sat + TEL.burn.unsat;
                    let satBias = total > 0 ? TEL.burn.sat / total : 0.5;
                    let assignment = positions.map(() => Math.random() < satBias);
                    let sat = clauses.every(c => checkSAT(assignment, c));
                    attempts.push({
                        x: w/2, y: h/2, sat,
                        angle: Math.random() * Math.PI * 2,
                        radius: 0, speed: sat ? 2.5 : 3.5,
                        life: 120
                    });
                    // Flip a random variable occasionally
                    if (Math.random() < 0.3) {
                        let flip = Math.floor(Math.random() * positions.length);
                        positions[flip].val = !positions[flip].val;
                    }
                }

                // Update attempts
                for (let i = attempts.length - 1; i >= 0; i--) {
                    let a = attempts[i];
                    if (a.sat) {
                        // Orbit outward then stabilize
                        a.radius = Math.min(a.radius + 2, 60);
                        a.angle += 0.04;
                        a.x = w/2 + Math.cos(a.angle) * a.radius;
                        a.y = h/2 + Math.sin(a.angle) * a.radius;
                    } else {
                        // Drift back toward center
                        a.x += (w/2 - a.x) * 0.08;
                        a.y += (h/2 - a.y) * 0.08;
                    }
                    a.life--;
                    let alpha = a.life / 120;
                    ctx.beginPath(); ctx.arc(a.x, a.y, 5, 0, 6.28);
                    ctx.fillStyle = a.sat ? `rgba(0,212,255,${alpha})` : `rgba(255,136,0,${alpha})`;
                    ctx.fill();
                    if (a.life <= 0) attempts.splice(i, 1);
                }

                // Label
                ctx.fillStyle = 'rgba(0,212,255,0.4)'; ctx.font = '11px monospace';
                ctx.fillText('Z3_SAT', w/2 - 20, h/2 - 12);
            };
        },

        "evolve_prune": function(ctx, w, h) {
            // EVOLVE mode + killed-signatures graveyard
            const TARGET_X = w / 2, TARGET_Y = 0;
            let nodes = [{x: w/2, y: h*0.85, angle: -Math.PI/2, depth: 0, fitness: 1, alive: true, age: 0}];
            let graveyard = []; // fallen branches
            let tick = 0;
            // Telemetry: new error rows → force-prune a live branch
            let telPrunePending = 0;
            setInterval(() => { telPrunePending += TEL.errors.delta; }, POLL_MS);

            return function frame() {
                ctx.fillStyle = 'rgba(3,3,3,0.14)'; ctx.fillRect(0, 0, w, h);
                tick++;
                // Telemetry-driven branch fall: each new error = one branch pruned
                if (telPrunePending > 0 && nodes.length > 1) {
                    telPrunePending--;
                    let victims = nodes.filter(n => n.alive && n.depth > 0);
                    if (victims.length) {
                        let v = victims[Math.floor(Math.random() * victims.length)];
                        v.fitness = 0; // will be pruned in normal prune pass below
                    }
                }

                // Draw graveyard reservoir (size scaled to real graveyard file count)
                let gCount = TEL.graveyard.count || graveyard.length;
                ctx.fillStyle = `rgba(255,136,0,${0.04 + Math.min(gCount/50,1)*0.12})`;
                ctx.fillRect(0, h*0.92, w, h*0.08);
                if (gCount > 0) {
                    ctx.fillStyle = 'rgba(255,136,0,0.3)'; ctx.font = '9px monospace';
                    ctx.fillText(`graveyard:${gCount}`, 6, h - 6);
                }
                for (let g of graveyard) {
                    g.y += g.vy; g.vy += 0.15;
                    g.alpha = Math.max(0, g.alpha - 0.008);
                    ctx.beginPath(); ctx.arc(g.x, g.y, 3, 0, 6.28);
                    ctx.fillStyle = `rgba(255,100,0,${g.alpha})`; ctx.fill();
                }
                graveyard = graveyard.filter(g => g.alpha > 0);

                // Branch growth step
                if (tick % 12 === 0 && nodes.length < 300) {
                    let newNodes = [];
                    for (let n of nodes) {
                        if (!n.alive || n.depth > 9) continue;
                        n.age++;
                        let spread = 0.35 + Math.random() * 0.15;
                        for (let d of [-spread, spread]) {
                            let a = n.angle + d + (Math.random() - 0.5) * 0.2;
                            let dx = Math.cos(a), dy = Math.sin(a);
                            let nx = n.x + dx * 18, ny = n.y + dy * 18;
                            let fitness = Math.cos(a - (-Math.PI/2)) + (Math.random() - 0.5) * 0.3;
                            newNodes.push({x: nx, y: ny, angle: a, depth: n.depth+1, fitness, alive: true, age: 0});
                        }
                        n.alive = false; // consumed into children
                    }
                    nodes = nodes.filter(n => n.alive || n.depth > 0);
                    nodes.push(...newNodes);
                }

                // Prune low-fitness; draw the rest
                for (let i = nodes.length - 1; i >= 0; i--) {
                    let n = nodes[i];
                    if (n.fitness < 0.1 && Math.random() < 0.04) {
                        graveyard.push({x: n.x, y: n.y, vy: -1, alpha: 0.9});
                        nodes.splice(i, 1); continue;
                    }
                    let brightness = Math.min(90, 40 + n.fitness * 50);
                    let sat = n.alive ? 100 : 60;
                    let hue = 120 + (1 - n.fitness) * 60;
                    let size = Math.max(1, 4 - n.depth * 0.3);
                    ctx.beginPath(); ctx.arc(n.x, n.y, size, 0, 6.28);
                    ctx.fillStyle = `hsl(${hue},${sat}%,${brightness}%)`; ctx.fill();
                }

                // Reset if tree reaches top edge
                if (nodes.some(n => n.y < h * 0.08)) {
                    for (let n of nodes) graveyard.push({x: n.x, y: n.y, vy: 0, alpha: 0.6});
                    nodes = [{x: w/2, y: h*0.85, angle: -Math.PI/2, depth: 0, fitness: 1, alive: true, age: 0}];
                    tick = 0;
                }
            };
        },

        "poincare": function(ctx, w, h) {
            let cx = w/2, cy = h/2, radius = Math.min(w,h)*0.45;
            let a = Array.from({length: 6}, (_,i) => ({ r: 0.01, th: (Math.PI/3)*i, g: 0, life: 0, d: false }));
            return function frame() {
                ctx.fillStyle = 'rgba(5, 1, 10, 0.1)'; ctx.fillRect(0, 0, w, h);
                ctx.beginPath(); ctx.arc(cx, cy, radius, 0, 6.28);
                ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.stroke();
                
                let len = a.length;
                for(let i=0; i<len; i++) {
                    let n = a[i]; if(n.d) {
                        ctx.fillStyle = `hsla(${260+(n.g*5)%80},100%,70%,0.2)`;
                        ctx.beginPath(); ctx.arc(cx+Math.cos(n.th)*n.r*radius, cy+Math.sin(n.th)*n.r*radius, Math.max(0.2, 6*(1-n.r*n.r)), 0, 6.28); ctx.fill();
                        continue; 
                    }
                    let scale = 1 - (n.r*n.r);
                    n.r += 0.005 * scale; n.life++;
                    if(n.r >= 0.99) { n.r = 0.99; n.d = true; }
                    if(n.life > 20 && Math.random() < 0.02 * (1/scale) && a.length < 4000) {
                        let off = (Math.random()*0.2+0.1)*scale;
                        a.push({r: n.r, th: n.th+off, g: n.g+1, life: 0, d: false});
                        a.push({r: n.r, th: n.th-off, g: n.g+1, life: 0, d: false});
                        n.d = true;
                    }
                    ctx.fillStyle = `hsla(${260+(n.g*5)%80},100%,60%,0.8)`;
                    ctx.beginPath(); ctx.arc(cx+Math.cos(n.th)*n.r*radius, cy+Math.sin(n.th)*n.r*radius, Math.max(0.2, 6*scale), 0, 6.28); ctx.fill();
                }
            };
        }
    };

    // --- AUTOTOMY CONTROLLER ---

    const instances = [];

    // Wave 2 engines that have live telemetry wiring
    const WAVE2_ENGINES = new Set(['drinfeld','autotomy','mobius_flow','z3_gate','evolve_prune']);

    // Map engine → which TEL bucket to use for badge status
    const ENGINE_TEL_MAP = {
        drinfeld:    () => ({ ok: TEL.routing.status === 'ok' ? true : TEL.routing.status === 'error' ? false : null, rowCount: TEL.routing.rowCount, ts: new Date().toLocaleTimeString() }),
        autotomy:    () => ({ ok: TEL.errors.status   === 'ok' ? true : TEL.errors.status   === 'error' ? false : null, rowCount: TEL.errors.rowCount,   ts: new Date().toLocaleTimeString() }),
        mobius_flow: () => ({ ok: TEL.mail.status     === 'ok' ? true : TEL.mail.status     === 'error' ? false : null, rowCount: TEL.mail.rowCount,     ts: new Date().toLocaleTimeString() }),
        z3_gate:     () => ({ ok: TEL.burn.status     === 'ok' ? true : TEL.burn.status     === 'error' ? false : null, rowCount: TEL.burn.sat + TEL.burn.unsat, ts: new Date().toLocaleTimeString() }),
        evolve_prune:() => ({ ok: TEL.errors.status   === 'ok' ? true : TEL.errors.status   === 'error' ? false : null, rowCount: TEL.errors.rowCount,   ts: new Date().toLocaleTimeString() }),
    };

    function mount(element) {
        const type = element.getAttribute('data-aop-dream');
        if (!ENGINES[type]) {
            console.error(`[AOP] Engine 0xAA failed: topology '${type}' not found.`);
            return;
        }

        // Inject live-indicator badge for Wave 2 engines
        if (WAVE2_ENGINES.has(type) && ENGINE_TEL_MAP[type]) {
            injectBadge(ENGINE_TEL_MAP[type]);
        }

        // Inject Canvas as full-page fixed background
        const canvas = document.createElement('canvas');
        canvas.style.position = 'fixed';
        canvas.style.top = '0';
        canvas.style.left = '0';
        canvas.style.width = '100vw';
        canvas.style.height = '100vh';
        canvas.style.zIndex = '0';
        canvas.style.pointerEvents = 'none';
        canvas.style.mixBlendMode = 'screen';

        document.body.insertBefore(canvas, document.body.firstChild);
        const ctx = canvas.getContext('2d', { alpha: false });

        let w, h, frameFn, reqId;

        function resize() {
            w = canvas.width = window.innerWidth;
            h = canvas.height = window.innerHeight;
            // Hot-reload physics matrix on resize
            frameFn = ENGINES[type](ctx, w, h);
        }

        window.addEventListener('resize', resize);
        resize();

        function loop() {
            frameFn();
            reqId = requestAnimationFrame(loop);
        }
        loop();

        instances.push({ element, canvas, reqId });
    }

    // --- STRANGE LOOP INITIALIZER ---

    function init() {
        const targets = document.querySelectorAll('[data-aop-dream]');
        targets.forEach(mount);
    }

    // Auto-init on load
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => { startPollers(); init(); });
    } else {
        startPollers();
        init();
    }

    return { mount, init, registry: Object.keys(ENGINES), telemetry: TEL };

})();
