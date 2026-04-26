/**
 * AOP DREAM TENSOR (aop-dreams.js)
 * Protocol: //8128// MIGRATION (Drinfeld Twist)
 * Subsystem Entanglement: Δ → JΔJ⁻¹
 * 
 * Usage: <div data-aop-dream="lorenz" style="position: relative; width: 100vw; height: 100vh;"></div>
 */

const AOP_DREAMS = (function() {
    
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

    function mount(element) {
        const type = element.getAttribute('data-aop-dream');
        if (!ENGINES[type]) {
            console.error(`[AOP] Engine 0xAA failed: topology '${type}' not found.`);
            return;
        }

        // Force container layout
        if (getComputedStyle(element).position === 'static') {
            element.style.position = 'relative';
        }
        element.style.overflow = 'hidden';

        // Inject Canvas
        const canvas = document.createElement('canvas');
        canvas.style.position = 'absolute';
        canvas.style.top = '0';
        canvas.style.left = '0';
        canvas.style.width = '100%';
        canvas.style.height = '100%';
        canvas.style.zIndex = '0';
        canvas.style.pointerEvents = 'none';
        canvas.style.mixBlendMode = 'screen';
        
        // Push content forward
        Array.from(element.children).forEach(child => {
            if (getComputedStyle(child).position === 'static') {
                child.style.position = 'relative';
            }
            child.style.zIndex = '1';
        });

        element.insertBefore(canvas, element.firstChild);
        const ctx = canvas.getContext('2d', { alpha: false });

        let w, h, frameFn, reqId;

        function resize() {
            const rect = element.getBoundingClientRect();
            w = canvas.width = rect.width;
            h = canvas.height = rect.height;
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
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    return { mount, init, registry: Object.keys(ENGINES) };

})();
