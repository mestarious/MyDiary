import React from 'react';

// ── Animated journal background overlay ─────────────────────────────────
export const JournalBgAnim: React.FC<{ type: string }> = ({ type }) => {
  const noise = (s: number, max: number) => (Math.sin(s * 99.73) * 0.5 + 0.5) * max;
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" style={{ zIndex: 0 }}>
      <style>{`
        @keyframes jbFall        { 0%{transform:translateY(-12vh)} 100%{transform:translateY(112vh)} }
        @keyframes jbSnow        { 0%{transform:translateY(-12vh) translateX(0)} 100%{transform:translateY(112vh) translateX(26px)} }
        @keyframes jbRise        { 0%{transform:translateY(0) scale(1);opacity:0} 12%{opacity:.9} 100%{transform:translateY(-95vh) translateX(16px) scale(.35);opacity:0} }
        @keyframes jbTwinkle     { 0%,100%{opacity:.12} 50%{opacity:1} }
        @keyframes jbMoonGlow    { 0%,100%{opacity:.8} 50%{opacity:1} }
        @keyframes jbAurora      { 0%{transform:scaleX(1) translateY(0);opacity:.18} 50%{transform:scaleX(1.15) translateY(-12px);opacity:.38} 100%{transform:scaleX(1) translateY(0);opacity:.18} }
        @keyframes jbFirefly     { 0%{transform:translate(0,0);opacity:0} 20%{opacity:.9} 80%{opacity:.7} 100%{transform:translate(var(--dx),var(--dy));opacity:0} }
        @keyframes jbSakura      { 0%{transform:translateY(-8vh) rotate(0deg)} 100%{transform:translateY(108vh) rotate(360deg)} }
        @keyframes jbLightning   { 0%,92%,100%{opacity:0} 93%,99%{opacity:.55} 96%{opacity:.1} }
        @keyframes jbMist        { 0%{transform:translateX(-8%) scaleY(1);opacity:.08} 50%{transform:translateX(8%) scaleY(1.1);opacity:.18} 100%{transform:translateX(-8%) scaleY(1);opacity:.08} }
        @keyframes jbSakuraSway  { 0%,100%{transform:translateX(0)} 50%{transform:translateX(18px)} }
        @keyframes jbButterfly   { 0%{transform:translate(0,0) rotate(-8deg);opacity:.45} 25%{transform:translate(18px,-28px) rotate(8deg) scaleX(-1);opacity:.8} 50%{transform:translate(35px,-8px) rotate(-8deg);opacity:.6} 75%{transform:translate(18px,-32px) rotate(8deg) scaleX(-1);opacity:.85} 100%{transform:translate(0,0) rotate(-8deg);opacity:.45} }
        @keyframes jbHeartsRise  { 0%{transform:translateY(0) scale(.4);opacity:0} 10%{opacity:.85} 85%{opacity:.5} 100%{transform:translateY(-110vh) scale(1.1);opacity:0} }
        @keyframes jbRoseFall    { 0%{transform:translateY(-10vh) rotate(0deg)} 100%{transform:translateY(112vh) rotate(380deg)} }
        @keyframes jbGlitter     { 0%,100%{opacity:.08;transform:scale(.7)} 50%{opacity:1;transform:scale(1.4)} }
        @keyframes jbPastelBlob  { 0%{transform:scaleX(1) translateY(0);opacity:.18} 50%{transform:scaleX(1.2) translateY(-15px);opacity:.38} 100%{transform:scaleX(1) translateY(0);opacity:.18} }
        /* ── kawaii scenes ── */
        @keyframes jbSunBob      { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-7px)} }
        @keyframes jbSunRays     { 0%{transform:rotate(0deg)} 100%{transform:rotate(360deg)} }
        @keyframes jbCloudFloat  { 0%{transform:translateX(0)} 50%{transform:translateX(18px)} 100%{transform:translateX(0)} }
        @keyframes jbBeeOrbit    { 0%{transform:translate(0,0)} 25%{transform:translate(52px,-38px)} 50%{transform:translate(90px,4px)} 75%{transform:translate(40px,38px)} 100%{transform:translate(0,0)} }
        @keyframes jbBeeWings    { 0%,100%{opacity:.9} 50%{opacity:.3} }
        @keyframes jbFloralSway  { 0%,100%{transform:rotate(-4deg)} 50%{transform:rotate(4deg)} }
        @keyframes jbKbutterfly  { 0%,100%{transform:translate(0,0) scaleX(1)} 35%{transform:translate(34px,-28px) scaleX(-1)} 70%{transform:translate(12px,-52px) scaleX(1)} }
        @keyframes jbOwlSway     { 0%,100%{transform:rotate(-6deg)} 50%{transform:rotate(6deg)} }
        @keyframes jbOwlBlink    { 0%,80%,100%{transform:scaleY(1)} 88%,94%{transform:scaleY(0.08)} }
        @keyframes jbMoonGlow2   { 0%,100%{filter:drop-shadow(0 0 8px rgba(255,240,160,0.5))} 50%{filter:drop-shadow(0 0 22px rgba(255,240,160,0.95))} }
        @keyframes jbShootStar   { 0%,70%,100%{transform:translate(0,0);opacity:0} 72%{opacity:1} 88%{transform:translate(-120px,120px);opacity:0} }
        @keyframes jbFishSwim    { 0%,100%{transform:translateX(0) scaleX(1)} 45%{transform:translateX(80px) scaleX(1)} 55%{transform:translateX(80px) scaleX(-1)} }
        @keyframes jbBubbleUp    { 0%{transform:translateY(0);opacity:.8} 100%{transform:translateY(-80px);opacity:0} }
        @keyframes jbWaveSlide   { 0%{transform:translateX(0)} 100%{transform:translateX(-50%)} }
        @keyframes jbMushroomBob { 0%,100%{transform:scaleY(1)} 50%{transform:scaleY(1.07)} }
        /* ── Pixar-style scenes ── */
        @keyframes jbCampFlicker  { 0%,100%{transform:scaleY(1) skewX(0deg);opacity:.85} 30%{transform:scaleY(1.1) skewX(-4deg);opacity:1} 70%{transform:scaleY(.9) skewX(3deg);opacity:.78} }
        @keyframes jbMoonPulse    { 0%,100%{transform:scale(1);filter:drop-shadow(0 0 18px rgba(220,210,130,.4))} 50%{transform:scale(1.035);filter:drop-shadow(0 0 38px rgba(245,235,160,.9))} }
        @keyframes jbStarBlink    { 0%,100%{opacity:.1} 50%{opacity:.95} }
        @keyframes jbCloudDrift   { 0%{transform:translateX(0)} 50%{transform:translateX(22px)} 100%{transform:translateX(0)} }
        @keyframes jbOwlBlink2    { 0%,82%,100%{transform:scaleY(1)} 85%,95%{transform:scaleY(0.06)} }
        @keyframes jbMushroomGlw  { 0%,100%{opacity:.6} 50%{opacity:1} }
        @keyframes jbSporeUp      { 0%{transform:translateY(0) scale(1);opacity:.7} 100%{transform:translateY(-65vh) translateX(8px) scale(.25);opacity:0} }
        @keyframes jbFishDrift    { 0%,100%{transform:translateX(0) scaleX(1)} 48%{transform:translateX(80px) scaleX(1)} 52%{transform:translateX(80px) scaleX(-1)} }
        @keyframes jbBubbleDrift  { 0%{transform:translateY(0) translateX(0);opacity:.7} 50%{transform:translateY(-30px) translateX(5px)} 100%{transform:translateY(-60px) translateX(-3px);opacity:0} }
        @keyframes jbShootMeteor  { 0%,74%,100%{transform:translate(0,0);opacity:0} 76%{opacity:1} 90%{transform:translate(-120px,120px);opacity:0} }
        @keyframes jbAutumnLeaf   { 0%{transform:translateY(-8vh) rotate(0deg)} 100%{transform:translateY(110vh) rotate(400deg)} }
        @keyframes jbBalloonFloat { 0%,100%{transform:translateY(0) translateX(0)} 35%{transform:translateY(-22px) translateX(10px)} 65%{transform:translateY(-38px) translateX(-6px)} }
        @keyframes jbBirdFly      { 0%{transform:translateX(-15vw)} 100%{transform:translateX(120vw)} }
        @keyframes jbSnowSlow     { 0%{transform:translateY(-10vh)} 100%{transform:translateY(112vh)} }
        @keyframes jbGlobeGlow    { 0%,100%{opacity:.25} 50%{opacity:.48} }
        @keyframes jbLanternRise  { 0%{transform:translateY(0) translateX(0);opacity:.85} 60%{transform:translateY(-55vh) translateX(12px)} 100%{transform:translateY(-100vh) translateX(-6px);opacity:0} }
        @keyframes jbLanternSway  { 0%,100%{transform:rotate(-5deg)} 50%{transform:rotate(5deg)} }
        /* ── cozy scenes ── */
        @keyframes jbSteamRise    { 0%{transform:translateY(0) scaleX(1);opacity:0} 15%{opacity:.5} 60%{opacity:.28} 100%{transform:translateY(-70px) scaleX(1.7);opacity:0} }
        @keyframes jbDropSlide    { 0%{transform:translateY(-8px);opacity:0} 12%{opacity:.7} 88%{opacity:.6} 100%{transform:translateY(88vh);opacity:0} }
        @keyframes jbSeedDrift    { 0%{transform:translate(0,0) rotate(0deg);opacity:0} 12%{opacity:.9} 88%{opacity:.7} 100%{transform:translate(var(--dx),-92vh) rotate(180deg);opacity:0} }
        @keyframes jbJellyRise    { 0%{transform:translateY(0) scale(1);opacity:0} 14%{opacity:.85} 85%{opacity:.6} 100%{transform:translateY(-96vh) scale(.7);opacity:0} }
        @keyframes jbJellyPulse   { 0%,100%{transform:scaleY(1) scaleX(1)} 50%{transform:scaleY(.82) scaleX(1.12)} }
        @keyframes jbBobaUp       { 0%{transform:translateY(0);opacity:0} 15%{opacity:.85} 100%{transform:translateY(-90vh);opacity:0} }
        @keyframes jbWindowGlow   { 0%,100%{opacity:.75} 50%{opacity:1} }
        @keyframes jbLightTwinkle { 0%,100%{opacity:.25;transform:scale(.85)} 50%{opacity:1;transform:scale(1.15)} }
        @keyframes jbKoiSwim      { 0%{transform:translateX(-12vw) rotate(6deg)} 50%{transform:translateX(50vw) rotate(-6deg)} 100%{transform:translateX(112vw) rotate(6deg)} }
        @keyframes jbRipple       { 0%{transform:scale(.3);opacity:.55} 100%{transform:scale(1.6);opacity:0} }
        @keyframes jbBunnyBob     { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-6px)} }
        @keyframes jbZzz          { 0%{transform:translate(0,0) scale(.7);opacity:0} 20%{opacity:.9} 100%{transform:translate(22px,-46px) scale(1.1);opacity:0} }
        @keyframes jbCatTail      { 0%,100%{transform:rotate(-4deg)} 50%{transform:rotate(10deg)} }
        /* ── Islamic scenes ── */
        @keyframes jbCrescentGlow { 0%,100%{filter:drop-shadow(0 0 12px rgba(245,235,170,0.5))} 50%{filter:drop-shadow(0 0 30px rgba(250,240,185,0.95))} }
        @keyframes jbLampSway     { 0%,100%{transform:rotate(-4deg)} 50%{transform:rotate(4deg)} }
        @keyframes jbLampGlow     { 0%,100%{opacity:.7} 50%{opacity:1} }
        @keyframes jbTawafRing    { 0%{transform:translate(-50%,-50%) rotate(0deg)} 100%{transform:translate(-50%,-50%) rotate(360deg)} }
        @keyframes jbGeoSpin      { 0%{transform:translate(-50%,-50%) rotate(0deg)} 100%{transform:translate(-50%,-50%) rotate(360deg)} }
        @keyframes jbGeoSpinRev   { 0%{transform:translate(-50%,-50%) rotate(360deg)} 100%{transform:translate(-50%,-50%) rotate(0deg)} }
        @keyframes jbCalligGlow   { 0%,100%{opacity:.55;filter:drop-shadow(0 0 10px rgba(250,230,160,0.4))} 50%{opacity:1;filter:drop-shadow(0 0 26px rgba(250,230,160,0.9))} }
        @keyframes jbRayPulse     { 0%,100%{opacity:.18;transform:translateX(-50%) scaleY(1)} 50%{opacity:.42;transform:translateX(-50%) scaleY(1.12)} }
        @keyframes jbRaySpin      { 0%{transform:translate(-50%,-50%) rotate(0deg)} 100%{transform:translate(-50%,-50%) rotate(360deg)} }
        @keyframes jbPalmSway     { 0%,100%{transform:rotate(-3deg)} 50%{transform:rotate(3deg)} }
        @keyframes jbGoldFloat    { 0%{transform:translateY(0) scale(1);opacity:0} 15%{opacity:.9} 100%{transform:translateY(-70vh) translateX(10px) scale(.4);opacity:0} }
        @keyframes jbDomeGlow     { 0%,100%{filter:drop-shadow(0 0 14px rgba(70,220,150,0.35))} 50%{filter:drop-shadow(0 0 30px rgba(90,240,170,0.7))} }
        @keyframes jbSunRise      { 0%,100%{transform:translateX(-50%) translateY(6px);opacity:.85} 50%{transform:translateX(-50%) translateY(0);opacity:1} }
      `}</style>

      {type === 'rain' && Array.from({ length: 30 }).map((_, i) => (
        <span key={i} style={{ position: 'absolute', left: `${noise(i,100)}%`, top: 0, width: '1.4px', height: `${10+noise(i+7,8)}vh`, background: 'linear-gradient(transparent,rgba(170,200,255,0.5))', willChange: 'transform', animation: `jbFall ${0.55+noise(i+7,0.7)}s linear ${-noise(i+3,3)}s infinite` }}/>
      ))}

      {type === 'snow' && Array.from({ length: 25 }).map((_, i) => {
        const s = 2 + noise(i, 4);
        return <span key={i} style={{ position: 'absolute', left: `${noise(i,100)}%`, top: 0, width: s, height: s, borderRadius: '50%', background: 'rgba(255,255,255,0.85)', willChange: 'transform', animation: `jbSnow ${4+noise(i+5,5)}s linear ${-noise(i+2,6)}s infinite` }}/>;
      })}

      {(type === 'stars' || type === 'moon') && Array.from({ length: 30 }).map((_, i) => {
        const s = 1 + noise(i, 2.2);
        return <span key={i} style={{ position: 'absolute', left: `${noise(i,100)}%`, top: `${noise(i+9,100)}%`, width: s, height: s, borderRadius: '50%', background: '#fff', animation: `jbTwinkle ${1.5+noise(i+4,3)}s ease-in-out ${-noise(i,4)}s infinite` }}/>;
      })}
      {type === 'moon' && <div style={{ position: 'absolute', top: '7%', right: '11%', width: 78, height: 78, borderRadius: '50%', background: 'radial-gradient(circle at 38% 38%, #fdf6d8, #e9dca0 60%, #d8c984)', boxShadow: '0 0 48px 14px rgba(245,235,180,0.32)', animation: 'jbMoonGlow 5s ease-in-out infinite' }}/>}

      {type === 'embers' && Array.from({ length: 20 }).map((_, i) => {
        const s = 2 + noise(i, 3);
        return <span key={i} style={{ position: 'absolute', left: `${noise(i,100)}%`, bottom: 0, width: s, height: s, borderRadius: '50%', background: 'radial-gradient(circle, #ffce8a, #ff7a33)', boxShadow: '0 0 6px rgba(255,140,60,0.7)', willChange: 'transform', animation: `jbRise ${3+noise(i+6,4)}s ease-out ${-noise(i,5)}s infinite` }}/>;
      })}

      {type === 'aurora' && [
        { col: 'rgba(32,200,160,0.22)', w: '70%', left: '5%',  top: '8%',  h: 90,  dur: 7 },
        { col: 'rgba(80,120,255,0.18)', w: '55%', left: '30%', top: '14%', h: 70,  dur: 9 },
        { col: 'rgba(160,80,255,0.15)', w: '50%', left: '45%', top: '6%',  h: 80,  dur: 11 },
        { col: 'rgba(20,220,140,0.12)', w: '40%', left: '15%', top: '22%', h: 55,  dur: 8 },
      ].map((a, i) => (
        <div key={i} style={{ position: 'absolute', left: a.left, top: a.top, width: a.w, height: a.h, borderRadius: '50%', background: a.col, filter: 'blur(28px)', animation: `jbAurora ${a.dur}s ease-in-out ${-i*1.8}s infinite` }}/>
      ))}
      {type === 'aurora' && Array.from({ length: 20 }).map((_, i) => {
        const s = 1 + noise(i, 1.5);
        return <span key={i} style={{ position: 'absolute', left: `${noise(i,100)}%`, top: `${noise(i+9,60)}%`, width: s, height: s, borderRadius: '50%', background: '#fff', animation: `jbTwinkle ${2+noise(i+4,3)}s ease-in-out ${-noise(i,4)}s infinite` }}/>;
      })}

      {type === 'fireflies' && Array.from({ length: 20 }).map((_, i) => {
        const dx = (noise(i+1,80)-40).toFixed(1);
        const dy = (noise(i+2,80)-40).toFixed(1);
        const s  = 3 + noise(i, 4);
        return <span key={i} style={{ position: 'absolute', left: `${noise(i,90)+5}%`, top: `${noise(i+8,80)+10}%`, width: s, height: s, borderRadius: '50%', background: 'radial-gradient(circle,#d4ff80,#88ff44)', boxShadow: `0 0 ${6+noise(i,8)}px rgba(160,255,80,0.8)`, ['--dx' as any]: `${dx}px`, ['--dy' as any]: `${dy}px`, willChange: 'transform', animation: `jbFirefly ${3+noise(i+3,4)}s ease-in-out ${-noise(i+1,5)}s infinite` }}/>;
      })}

      {type === 'sakura' && Array.from({ length: 20 }).map((_, i) => {
        const s = 6 + noise(i, 8);
        return <span key={i} style={{ position: 'absolute', left: `${noise(i,100)}%`, top: 0, fontSize: s, lineHeight: 1, willChange: 'transform', animation: `jbSakura ${5+noise(i+4,6)}s linear ${-noise(i+2,8)}s infinite, jbSakuraSway ${2+noise(i,2)}s ease-in-out ${-noise(i,2)}s infinite` }}>🌸</span>;
      })}

      {type === 'lightning' && Array.from({ length: 5 }).map((_, i) => (
        <div key={i} style={{ position: 'absolute', left: `${15+noise(i,70)}%`, top: '5%', width: 2, height: `${30+noise(i+3,40)}vh`, background: 'linear-gradient(180deg,rgba(200,220,255,0.9),rgba(150,180,255,0.2))', filter: 'blur(1px)', boxShadow: '0 0 12px rgba(180,210,255,0.8)', animation: `jbLightning ${4+noise(i,6)}s linear ${-noise(i+2,8)}s infinite` }}/>
      ))}
      {type === 'lightning' && Array.from({ length: 20 }).map((_, i) => {
        const s = 1 + noise(i, 1.5);
        return <span key={i} style={{ position: 'absolute', left: `${noise(i,100)}%`, top: `${noise(i+9,100)}%`, width: s, height: s, borderRadius: '50%', background: 'rgba(200,220,255,0.6)', animation: `jbTwinkle ${1+noise(i+4,2)}s ease-in-out ${-noise(i,3)}s infinite` }}/>;
      })}

      {type === 'mist' && Array.from({ length: 6 }).map((_, i) => (
        <div key={i} style={{ position: 'absolute', left: '-10%', top: `${10+i*15}%`, width: '120%', height: `${40+noise(i,30)}px`, background: 'rgba(180,200,230,0.07)', filter: 'blur(18px)', borderRadius: '50%', animation: `jbMist ${6+noise(i+2,5)}s ease-in-out ${-noise(i,6)}s infinite` }}/>
      ))}

      {/* ── Butterflies ── */}
      {type === 'butterflies' && Array.from({ length: 12 }).map((_, i) => {
        const sz = 18 + noise(i, 18);
        return <span key={i} style={{ position: 'absolute', left: `${noise(i,85)+5}%`, top: `${noise(i+3,75)+8}%`, fontSize: sz, lineHeight: 1, animation: `jbButterfly ${4+noise(i+1,4)}s ease-in-out ${-noise(i,5)}s infinite` }}>🦋</span>;
      })}

      {/* ── Floating Hearts ── */}
      {type === 'hearts' && Array.from({ length: 18 }).map((_, i) => {
        const sz = 14 + noise(i, 20);
        const hearts = ['💕','💖','💗','💓','🩷','💝'];
        return <span key={i} style={{ position: 'absolute', left: `${noise(i,90)+5}%`, bottom: `-${noise(i,10)+5}%`, fontSize: sz, lineHeight: 1, willChange: 'transform', animation: `jbHeartsRise ${5+noise(i+2,5)}s ease-in ${-noise(i,8)}s infinite` }}>{hearts[i % hearts.length]}</span>;
      })}

      {/* ── Rose Petals ── */}
      {type === 'rose_petals' && Array.from({ length: 22 }).map((_, i) => {
        const sz = 10 + noise(i, 14);
        const petals = ['🌹','🌸','🥀','🪷'];
        return <span key={i} style={{ position: 'absolute', left: `${noise(i,95)+2}%`, top: 0, fontSize: sz, lineHeight: 1, willChange: 'transform', animation: `jbRoseFall ${5+noise(i+3,6)}s linear ${-noise(i,8)}s infinite` }}>{petals[i % petals.length]}</span>;
      })}

      {/* ── Glitter Stars ── */}
      {type === 'glitter' && Array.from({ length: 50 }).map((_, i) => {
        const s = 2 + noise(i, 5);
        const glitterCols = ['#ff88cc','#cc88ff','#88ccff','#ffcc88','#ffffff','#ffaaee'];
        return <span key={i} style={{ position: 'absolute', left: `${noise(i,100)}%`, top: `${noise(i+7,100)}%`, width: s, height: s, borderRadius: '50%', background: glitterCols[i % glitterCols.length], boxShadow: `0 0 ${4+noise(i,6)}px ${glitterCols[i % glitterCols.length]}`, animation: `jbGlitter ${0.8+noise(i+2,2.2)}s ease-in-out ${-noise(i+1,3)}s infinite` }}/>;
      })}

      {/* ── Pastel Dream blobs ── */}
      {type === 'pastel_dream' && [
        { col: 'rgba(255,182,213,0.25)', w: 180, left: '5%',  top: '10%', dur: 7 },
        { col: 'rgba(182,182,255,0.22)', w: 160, left: '55%', top: '5%',  dur: 9 },
        { col: 'rgba(182,255,213,0.20)', w: 200, left: '20%', top: '55%', dur: 11 },
        { col: 'rgba(255,220,182,0.20)', w: 150, left: '65%', top: '50%', dur: 8 },
        { col: 'rgba(213,182,255,0.18)', w: 140, left: '40%', top: '30%', dur: 10 },
      ].map((b, i) => (
        <div key={i} style={{ position: 'absolute', left: b.left, top: b.top, width: b.w, height: b.w * 0.6, borderRadius: '50%', background: b.col, filter: 'blur(32px)', animation: `jbPastelBlob ${b.dur}s ease-in-out ${-i*1.5}s infinite` }}/>
      ))}
      {type === 'pastel_dream' && Array.from({ length: 15 }).map((_, i) => {
        const sparkles = ['✨','🌟','💫','⭐'];
        const sz = 10 + noise(i, 12);
        return <span key={i} style={{ position: 'absolute', left: `${noise(i,90)+5}%`, top: `${noise(i+4,85)+5}%`, fontSize: sz, animation: `jbTwinkle ${1.5+noise(i+3,3)}s ease-in-out ${-noise(i,3)}s infinite` }}>{sparkles[i % sparkles.length]}</span>;
      })}

      {/* ══════════════ KAWAII GARDEN ══════════════ */}
      {type === 'kawaii_garden' && (<>
        {/* Sun */}
        <div style={{ position:'absolute', top:26, right:26, animation:'jbSunBob 4s ease-in-out infinite' }}>
          <svg width="84" height="84" viewBox="0 0 84 84">
            <g style={{ transformOrigin:'42px 42px', animation:'jbSunRays 10s linear infinite' }}>
              {[0,45,90,135,180,225,270,315].map((d,i)=>(
                <polygon key={i} points="40,6 44,6 42,0" fill="#FFD600"
                  style={{ transformOrigin:'42px 42px', transform:`rotate(${d}deg)` }}/>
              ))}
            </g>
            <circle cx="42" cy="42" r="24" fill="#FFE22A" stroke="#FFD600" strokeWidth="1.5"/>
            <ellipse cx="35" cy="39" rx="3.2" ry="3.8" fill="#7B4F28"/>
            <ellipse cx="49" cy="39" rx="3.2" ry="3.8" fill="#7B4F28"/>
            <path d="M35,50 Q42,59 49,50" stroke="#7B4F28" strokeWidth="2.2" fill="none" strokeLinecap="round"/>
            <ellipse cx="29" cy="46" rx="6" ry="4" fill="#FF7043" opacity="0.42"/>
            <ellipse cx="55" cy="46" rx="6" ry="4" fill="#FF7043" opacity="0.42"/>
          </svg>
        </div>
        {/* Rainbow */}
        <div style={{ position:'absolute', top:'20%', left:0, right:0, display:'flex', justifyContent:'center', opacity:0.5, pointerEvents:'none' }}>
          <svg width="310" height="115" viewBox="0 0 310 115">
            {([['#FF4444',95],['#FF9933',85],['#FFEE00',75],['#44BB55',65],['#3388FF',55]] as [string,number][]).map(([c,r],i)=>(
              <path key={i} d={`M8,112 A${r},${r} 0 0,1 302,112`} fill="none" stroke={c} strokeWidth="7" opacity="0.75"/>
            ))}
          </svg>
        </div>
        {/* Cloud 1 */}
        <div style={{ position:'absolute', top:'13%', left:'5%', animation:'jbCloudFloat 8s ease-in-out infinite' }}>
          <svg width="104" height="54" viewBox="0 0 104 54">
            <ellipse cx="52" cy="38" rx="40" ry="17" fill="white" opacity="0.92"/>
            <ellipse cx="33" cy="32" rx="23" ry="20" fill="white" opacity="0.92"/>
            <ellipse cx="70" cy="29" rx="21" ry="18" fill="white" opacity="0.92"/>
          </svg>
        </div>
        {/* Cloud 2 */}
        <div style={{ position:'absolute', top:'25%', right:'6%', animation:'jbCloudFloat 12s ease-in-out 3s infinite' }}>
          <svg width="82" height="44" viewBox="0 0 82 44">
            <ellipse cx="41" cy="32" rx="32" ry="14" fill="white" opacity="0.86"/>
            <ellipse cx="25" cy="26" rx="19" ry="15" fill="white" opacity="0.86"/>
            <ellipse cx="58" cy="23" rx="17" ry="13" fill="white" opacity="0.86"/>
          </svg>
        </div>
        {/* Bee */}
        <div style={{ position:'absolute', top:'36%', left:'16%', animation:'jbBeeOrbit 6s ease-in-out infinite' }}>
          <svg width="40" height="32" viewBox="0 0 40 32">
            <ellipse cx="14" cy="10" rx="12" ry="7" fill="rgba(210,238,255,0.88)" style={{ animation:'jbBeeWings 0.18s ease-in-out infinite' }}/>
            <ellipse cx="26" cy="10" rx="12" ry="7" fill="rgba(210,238,255,0.88)" style={{ animation:'jbBeeWings 0.18s ease-in-out 0.09s infinite' }}/>
            <ellipse cx="20" cy="21" rx="12" ry="9" fill="#FFD600"/>
            <rect x="10" y="18" width="20" height="4" rx="1.5" fill="#222"/>
            <rect x="10" y="23" width="20" height="3" rx="1.5" fill="#222"/>
            <circle cx="16" cy="16" r="1.8" fill="#222"/>
            <circle cx="24" cy="16" r="1.8" fill="#222"/>
            <line x1="17" y1="13" x2="13" y2="4" stroke="#222" strokeWidth="1.3" strokeLinecap="round"/>
            <circle cx="12" cy="3.5" r="2.2" fill="#222"/>
            <line x1="23" y1="13" x2="27" y2="4" stroke="#222" strokeWidth="1.3" strokeLinecap="round"/>
            <circle cx="28" cy="3.5" r="2.2" fill="#222"/>
          </svg>
        </div>
        {/* Butterfly */}
        <div style={{ position:'absolute', top:'44%', left:'58%', animation:'jbKbutterfly 7s ease-in-out 1s infinite' }}>
          <svg width="46" height="38" viewBox="0 0 46 38">
            <ellipse cx="18" cy="15" rx="14" ry="11" fill="#FF85C0" opacity="0.85"/>
            <ellipse cx="28" cy="15" rx="14" ry="11" fill="#FF85C0" opacity="0.85"/>
            <ellipse cx="18" cy="28" rx="9" ry="7" fill="#FF4DA0" opacity="0.75"/>
            <ellipse cx="28" cy="28" rx="9" ry="7" fill="#FF4DA0" opacity="0.75"/>
            <ellipse cx="23" cy="21" rx="2.5" ry="10" fill="#8B1A5E"/>
            <line x1="23" y1="13" x2="18" y2="5" stroke="#8B1A5E" strokeWidth="1.3"/>
            <line x1="23" y1="13" x2="28" y2="5" stroke="#8B1A5E" strokeWidth="1.3"/>
            <circle cx="18" cy="4.5" r="2" fill="#8B1A5E"/>
            <circle cx="28" cy="4.5" r="2" fill="#8B1A5E"/>
          </svg>
        </div>
        {/* Grass strip */}
        <div style={{ position:'absolute', bottom:0, left:0, right:0, height:90, pointerEvents:'none' }}>
          <svg width="100%" height="90" viewBox="0 0 390 90" preserveAspectRatio="none">
            <ellipse cx="195" cy="118" rx="270" ry="82" fill="#A8D85A" opacity="0.88"/>
          </svg>
        </div>
        {/* Flowers */}
        {(['8%','20%','32%','46%','60%','72%','86%'] as string[]).map((l,i)=>(
          <div key={i} style={{ position:'absolute', bottom:'6%', left:l, transformOrigin:'50% 100%', animation:`jbFloralSway ${2.4+i*0.3}s ease-in-out ${i*0.55}s infinite` }}>
            <svg width="34" height="52" viewBox="0 0 34 52">
              <line x1="17" y1="28" x2="17" y2="50" stroke="#5A8F20" strokeWidth="2.5"/>
              {[0,60,120,180,240,300].map((deg,j)=>(
                <g key={j} transform={`rotate(${deg} 17 28)`}>
                  <ellipse cx="17" cy="19" rx="5" ry="9" fill={['#FFE033','#FF6B6B','#FF85C0','#6BCB77','#FFB347','#9B59FF'][i%6]} opacity="0.92"/>
                </g>
              ))}
              <circle cx="17" cy="28" r="6.5" fill="#FFD600"/>
            </svg>
          </div>
        ))}
        {/* Floating hearts */}
        {[0,1,2,3].map(i=>(
          <span key={i} style={{ position:'absolute', left:`${16+i*20}%`, bottom:'14%', fontSize:11+i*4, lineHeight:1, animation:`jbHeartsRise ${4+i*1.2}s ease-in ${i*2.2}s infinite` }}>💕</span>
        ))}
      </>)}

      {/* ══════════════ KAWAII NIGHT ══════════════ */}
      {type === 'kawaii_night' && (<>
        {/* Stars */}
        {Array.from({length:38}).map((_,i)=>{
          const s = 1+noise(i,2.5);
          return <span key={i} style={{ position:'absolute', left:`${noise(i,100)}%`, top:`${noise(i+9,88)}%`, width:s, height:s, borderRadius:'50%', background:'#fff', animation:`jbTwinkle ${1.5+noise(i+4,3)}s ease-in-out ${-noise(i,4)}s infinite` }}/>;
        })}
        {/* Crescent moon */}
        <div style={{ position:'absolute', top:28, right:28, animation:'jbMoonGlow2 5s ease-in-out infinite' }}>
          <svg width="72" height="72" viewBox="0 0 72 72">
            <circle cx="36" cy="36" r="30" fill="#FFF8DC"/>
            <circle cx="52" cy="26" r="24" fill="#1c1535"/>
            <ellipse cx="27" cy="40" rx="3" ry="3.5" fill="#8B6914"/>
            <ellipse cx="38" cy="42" rx="3" ry="3.5" fill="#8B6914"/>
            <path d="M27,50 Q32.5,57 38,50" stroke="#8B6914" strokeWidth="2" fill="none" strokeLinecap="round"/>
          </svg>
        </div>
        {/* Shooting stars */}
        {[0,1,2].map(i=>(
          <div key={i} style={{ position:'absolute', top:`${6+i*13}%`, right:`${8+i*18}%`, width:90, height:3, background:'linear-gradient(90deg,rgba(255,255,255,0.95),transparent)', borderRadius:2, animation:`jbShootStar ${7+i*4}s linear ${i*3.5}s infinite`, transform:'rotate(-32deg)' }}/>
        ))}
        {/* Mushrooms */}
        {([{l:'10%',col:'#E84545'},{l:'55%',col:'#7B3F14'},{l:'78%',col:'#E87070'}] as {l:string,col:string}[]).map((m,i)=>(
          <div key={i} style={{ position:'absolute', bottom:'7%', left:m.l, animation:`jbMushroomBob ${2+i*0.5}s ease-in-out ${i*0.8}s infinite` }}>
            <svg width="44" height="58" viewBox="0 0 44 58">
              <rect x="14" y="34" width="16" height="22" rx="4" fill="#EDD5A3"/>
              <ellipse cx="22" cy="34" rx="22" ry="16" fill={m.col}/>
              <circle cx="15" cy="27" r="4.5" fill="white" opacity="0.88"/>
              <circle cx="27" cy="24" r="3.5" fill="white" opacity="0.88"/>
              <circle cx="28" cy="33" r="3" fill="white" opacity="0.88"/>
            </svg>
          </div>
        ))}
        {/* Owl on branch */}
        <div style={{ position:'absolute', bottom:'17%', left:'18%', transformOrigin:'50% 100%', animation:'jbOwlSway 3.5s ease-in-out infinite' }}>
          <svg width="80" height="100" viewBox="0 0 80 100">
            {/* Branch */}
            <line x1="-20" y1="80" x2="100" y2="80" stroke="#5D3A1A" strokeWidth="9" strokeLinecap="round"/>
            <line x1="22" y1="80" x2="12" y2="96" stroke="#5D3A1A" strokeWidth="6" strokeLinecap="round"/>
            {/* Body */}
            <ellipse cx="40" cy="60" rx="24" ry="28" fill="#9B7A28"/>
            <ellipse cx="40" cy="68" rx="15" ry="18" fill="#F5DEB3"/>
            {/* Breast bars */}
            {[0,1,2,3].map(i=>(<line key={i} x1="28" y1={60+i*5} x2="52" y2={60+i*5} stroke="#C4A03A" strokeWidth="1.2" opacity="0.5"/>))}
            {/* Head */}
            <circle cx="40" cy="30" r="22" fill="#9B7A28"/>
            {/* Ear tufts */}
            <polygon points="28,14 24,2 32,12" fill="#7A5E1A"/>
            <polygon points="52,14 56,2 48,12" fill="#7A5E1A"/>
            {/* Eye whites */}
            <circle cx="30" cy="30" r="11" fill="#F5DEB3"/>
            <circle cx="50" cy="30" r="11" fill="#F5DEB3"/>
            {/* Eyes with blink */}
            <g style={{ transformBox:'fill-box', transformOrigin:'center', animation:'jbOwlBlink 4.5s ease-in-out infinite' }}>
              <circle cx="30" cy="30" r="8" fill="#3D2B1F"/>
              <circle cx="27" cy="27" r="2.5" fill="white"/>
            </g>
            <g style={{ transformBox:'fill-box', transformOrigin:'center', animation:'jbOwlBlink 4.5s ease-in-out 0.12s infinite' }}>
              <circle cx="50" cy="30" r="8" fill="#3D2B1F"/>
              <circle cx="47" cy="27" r="2.5" fill="white"/>
            </g>
            {/* Beak */}
            <polygon points="40,32 35,40 45,40" fill="#FF9800"/>
            {/* Wing hints */}
            <ellipse cx="18" cy="58" rx="8" ry="18" fill="#7A5E1A" opacity="0.6"/>
            <ellipse cx="62" cy="58" rx="8" ry="18" fill="#7A5E1A" opacity="0.6"/>
            {/* Talons */}
            <line x1="32" y1="80" x2="28" y2="88" stroke="#FF9800" strokeWidth="2.2" strokeLinecap="round"/>
            <line x1="32" y1="88" x2="22" y2="90" stroke="#FF9800" strokeWidth="2" strokeLinecap="round"/>
            <line x1="32" y1="88" x2="32" y2="94" stroke="#FF9800" strokeWidth="2" strokeLinecap="round"/>
            <line x1="32" y1="88" x2="40" y2="90" stroke="#FF9800" strokeWidth="2" strokeLinecap="round"/>
            <line x1="48" y1="80" x2="52" y2="88" stroke="#FF9800" strokeWidth="2.2" strokeLinecap="round"/>
            <line x1="48" y1="88" x2="40" y2="90" stroke="#FF9800" strokeWidth="2" strokeLinecap="round"/>
            <line x1="48" y1="88" x2="48" y2="94" stroke="#FF9800" strokeWidth="2" strokeLinecap="round"/>
            <line x1="48" y1="88" x2="58" y2="90" stroke="#FF9800" strokeWidth="2" strokeLinecap="round"/>
          </svg>
        </div>
        {/* Sparkle emojis */}
        {Array.from({length:8}).map((_,i)=>(
          <span key={i} style={{ position:'absolute', left:`${noise(i+20,90)+5}%`, top:`${noise(i+30,60)+8}%`, fontSize:10+noise(i,8), animation:`jbTwinkle ${2+noise(i,3)}s ease-in-out ${-noise(i,3)}s infinite` }}>✨</span>
        ))}
      </>)}

      {/* ══════════════ KAWAII OCEAN ══════════════ */}
      {type === 'kawaii_ocean' && (<>
        {/* Sun (top-left) */}
        <div style={{ position:'absolute', top:26, left:26, animation:'jbSunBob 5s ease-in-out infinite' }}>
          <svg width="72" height="72" viewBox="0 0 72 72">
            <g style={{ transformOrigin:'36px 36px', animation:'jbSunRays 12s linear infinite' }}>
              {[0,45,90,135,180,225,270,315].map((d,i)=>(
                <polygon key={i} points="34,5 38,5 36,0" fill="#FFD600"
                  style={{ transformOrigin:'36px 36px', transform:`rotate(${d}deg)` }}/>
              ))}
            </g>
            <circle cx="36" cy="36" r="20" fill="#FFE22A" stroke="#FFD600" strokeWidth="1.5"/>
            <ellipse cx="30" cy="34" rx="2.8" ry="3.2" fill="#7B4F28"/>
            <ellipse cx="42" cy="34" rx="2.8" ry="3.2" fill="#7B4F28"/>
            <path d="M30,43 Q36,50 42,43" stroke="#7B4F28" strokeWidth="2" fill="none" strokeLinecap="round"/>
            <ellipse cx="25" cy="40" rx="5" ry="3.5" fill="#FF7043" opacity="0.4"/>
            <ellipse cx="47" cy="40" rx="5" ry="3.5" fill="#FF7043" opacity="0.4"/>
          </svg>
        </div>
        {/* Cloud 1 */}
        <div style={{ position:'absolute', top:'10%', left:'28%', animation:'jbCloudFloat 9s ease-in-out infinite' }}>
          <svg width="100" height="52" viewBox="0 0 100 52">
            <ellipse cx="50" cy="36" rx="38" ry="16" fill="white" opacity="0.9"/>
            <ellipse cx="32" cy="30" rx="22" ry="18" fill="white" opacity="0.9"/>
            <ellipse cx="68" cy="28" rx="20" ry="16" fill="white" opacity="0.9"/>
          </svg>
        </div>
        {/* Cloud 2 */}
        <div style={{ position:'absolute', top:'6%', right:'10%', animation:'jbCloudFloat 13s ease-in-out 2s infinite' }}>
          <svg width="78" height="40" viewBox="0 0 78 40">
            <ellipse cx="39" cy="28" rx="30" ry="13" fill="white" opacity="0.85"/>
            <ellipse cx="23" cy="22" rx="18" ry="14" fill="white" opacity="0.85"/>
            <ellipse cx="55" cy="20" rx="16" ry="12" fill="white" opacity="0.85"/>
          </svg>
        </div>
        {/* Ocean waves */}
        <div style={{ position:'absolute', bottom:0, left:0, right:0, height:'48%', overflow:'hidden' }}>
          <svg width="200%" height="100%" viewBox="0 0 780 220" preserveAspectRatio="none" style={{ position:'absolute', bottom:0, animation:'jbWaveSlide 4s linear infinite' }}>
            <path d="M0,80 Q50,48 100,80 Q150,112 200,80 Q250,48 300,80 Q350,112 400,80 Q450,48 500,80 Q550,112 600,80 Q650,48 700,80 Q750,112 780,80 L780,220 L0,220 Z" fill="rgba(74,158,240,0.35)"/>
          </svg>
          <svg width="200%" height="100%" viewBox="0 0 780 220" preserveAspectRatio="none" style={{ position:'absolute', bottom:0, animation:'jbWaveSlide 6s linear 1s infinite' }}>
            <path d="M0,100 Q50,68 100,100 Q150,132 200,100 Q250,68 300,100 Q350,132 400,100 Q450,68 500,100 Q550,132 600,100 Q650,68 700,100 Q750,132 780,100 L780,220 L0,220 Z" fill="rgba(50,130,220,0.45)"/>
          </svg>
          <svg width="200%" height="100%" viewBox="0 0 780 220" preserveAspectRatio="none" style={{ position:'absolute', bottom:0, animation:'jbWaveSlide 8s linear 0.5s infinite' }}>
            <path d="M0,120 Q50,88 100,120 Q150,152 200,120 Q250,88 300,120 Q350,152 400,120 Q450,88 500,120 Q550,152 600,120 Q650,88 700,120 Q750,152 780,120 L780,220 L0,220 Z" fill="rgba(30,110,200,0.55)"/>
          </svg>
        </div>
        {/* Fish */}
        {([{t:'54%',l:'5%',col:'#FF6B6B',d:0,dur:7},{t:'62%',l:'38%',col:'#4D9DE0',d:1.5,dur:9},{t:'70%',l:'60%',col:'#FFE033',d:0.8,dur:6}] as {t:string,l:string,col:string,d:number,dur:number}[]).map((f,i)=>(
          <div key={i} style={{ position:'absolute', top:f.t, left:f.l, animation:`jbFishSwim ${f.dur}s ease-in-out ${f.d}s infinite` }}>
            <svg width="44" height="28" viewBox="0 0 44 28">
              <polygon points="38,14 50,5 50,23" fill={f.col}/>
              <ellipse cx="22" cy="14" rx="18" ry="11" fill={f.col}/>
              <ellipse cx="16" cy="14" rx="7" ry="5" fill={f.col} opacity="0.7"/>
              <circle cx="12" cy="10" r="3.5" fill="white"/>
              <circle cx="11" cy="10" r="2" fill="#333"/>
            </svg>
          </div>
        ))}
        {/* Bubbles */}
        {Array.from({length:10}).map((_,i)=>{
          const s = 5+noise(i,9);
          return <div key={i} style={{ position:'absolute', bottom:`${18+noise(i,20)}%`, left:`${noise(i,88)+6}%`, width:s, height:s, borderRadius:'50%', border:`1.5px solid rgba(74,144,226,0.55)`, background:'rgba(255,255,255,0.22)', animation:`jbBubbleUp ${3+noise(i,4)}s ease-out ${-noise(i,4)}s infinite` }}/>;
        })}
        {/* Seabed sandy strip */}
        <div style={{ position:'absolute', bottom:0, left:0, right:0, height:28, background:'linear-gradient(180deg,rgba(240,200,140,0) 0%,rgba(220,180,110,0.6) 100%)' }}/>
        {/* Starfish + seashell */}
        <span style={{ position:'absolute', bottom:'3%', left:'22%', fontSize:20, opacity:0.7 }}>⭐</span>
        <span style={{ position:'absolute', bottom:'2.5%', left:'68%', fontSize:18, opacity:0.65 }}>🐚</span>
      </>)}

      {/* ══════════════ CAMPFIRE NIGHT ══════════════ */}
      {type === 'campfire_anim' && (<>
        {Array.from({length:24}).map((_,i) => { const s=1+noise(i,2.5); return <span key={i} style={{ position:'absolute', left:`${noise(i,100)}%`, top:`${noise(i+9,65)}%`, width:s, height:s, borderRadius:'50%', background:'rgba(255,255,255,0.85)', animation:`jbTwinkle ${2+noise(i+4,3)}s ease-in-out ${-noise(i,4)}s infinite` }}/>; })}
        <div style={{ position:'absolute', bottom:0, left:'20%', width:'60%', height:100, background:'radial-gradient(ellipse,rgba(255,100,20,.28),transparent)', filter:'blur(22px)', zIndex:1 }}/>
        {[{left:'43%',w:20,h:52,dur:.72,dl:0},{left:'47%',w:14,h:68,dur:.88,dl:.1},{left:'50%',w:22,h:78,dur:.65,dl:.05},{left:'54%',w:14,h:62,dur:.9,dl:.15},{left:'57%',w:16,h:48,dur:.76,dl:.2}].map((fl,i)=>(
          <div key={i} style={{ position:'absolute', bottom:'8%', left:fl.left, width:fl.w, height:fl.h, background:'radial-gradient(ellipse at 50% 100%,#ff6a00,#ff4500 40%,rgba(255,120,0,.28) 82%,transparent)', borderRadius:'50% 50% 30% 30%', filter:'blur(3px)', animation:`jbCampFlicker ${fl.dur}s ease-in-out ${fl.dl}s infinite`, zIndex:2 }}/>
        ))}
        {Array.from({length:18}).map((_,i) => { const s=2+noise(i,3); return <span key={i} style={{ position:'absolute', left:`${44+noise(i,14)}%`, bottom:'8%', width:s, height:s, borderRadius:'50%', background:'radial-gradient(circle,#ffe066,#ff7e00)', boxShadow:'0 0 6px rgba(255,140,30,.8)', willChange:'transform', animation:`jbRise ${2.5+noise(i+5,3.5)}s ease-out ${-noise(i,4)}s infinite`, zIndex:3 }}/>; })}
        <div style={{ position:'absolute', bottom:'7%', left:'42%', width:'16%', height:10, background:'#2a1506', borderRadius:6, zIndex:2 }}/>
      </>)}

      {/* ══════════════ BLINKING MOON ══════════════ */}
      {type === 'moonblink' && (<>
        {Array.from({length:35}).map((_,i) => { const s=1+noise(i,2.5); return <span key={i} style={{ position:'absolute', left:`${noise(i,100)}%`, top:`${noise(i+9,90)}%`, width:s, height:s, borderRadius:'50%', background:'#fff', animation:`jbStarBlink ${1.5+noise(i+4,4)}s ease-in-out ${-noise(i,5)}s infinite` }}/>; })}
        <div style={{ position:'absolute', top:'8%', right:'12%', animation:'jbMoonPulse 4s ease-in-out infinite', zIndex:2 }}>
          <div style={{ width:100, height:100, borderRadius:'50%', background:'radial-gradient(circle at 35% 35%,#fffde0,#ffe8a0 60%,#d4bc60)', boxShadow:'0 0 40px 10px rgba(240,220,100,.35)' }}/>
        </div>
        <div style={{ position:'absolute', top:'16%', left:'-15%', width:'45%', height:50, background:'rgba(180,200,240,.07)', borderRadius:'50%', filter:'blur(18px)', animation:'jbCloudDrift 14s ease-in-out infinite', zIndex:1 }}/>
        <div style={{ position:'absolute', top:'22%', left:'55%', width:'35%', height:40, background:'rgba(180,200,240,.05)', borderRadius:'50%', filter:'blur(14px)', animation:'jbCloudDrift 18s ease-in-out 3s infinite', zIndex:1 }}/>
      </>)}

      {/* ══════════════ OWL & TREE ══════════════ */}
      {type === 'owl_tree' && (<>
        {Array.from({length:28}).map((_,i) => { const s=1+noise(i,2); return <span key={i} style={{ position:'absolute', left:`${noise(i,100)}%`, top:`${noise(i+9,70)}%`, width:s, height:s, borderRadius:'50%', background:'rgba(255,255,255,0.8)', animation:`jbStarBlink ${2+noise(i+4,3)}s ease-in-out ${-noise(i,4)}s infinite` }}/>; })}
        <div style={{ position:'absolute', top:'6%', right:'10%', width:72, height:72, borderRadius:'50%', background:'radial-gradient(circle at 38% 38%,#fffadc,#e8d890 60%,#c8ba60)', boxShadow:'0 0 28px 8px rgba(230,210,80,.3)', animation:'jbMoonGlow 6s ease-in-out infinite', zIndex:2 }}/>
        <div style={{ position:'absolute', bottom:0, left:'18%', zIndex:3 }}>
          <svg width="200" height="420" viewBox="0 0 200 420" style={{ overflow:'visible' }}>
            <rect x="86" y="200" width="28" height="220" rx="8" fill="#120900"/>
            <path d="M100,250 Q42,215 8,190" stroke="#120900" strokeWidth="18" fill="none" strokeLinecap="round"/>
            <path d="M100,215 Q152,178 182,155" stroke="#120900" strokeWidth="15" fill="none" strokeLinecap="round"/>
            <path d="M42,215 Q8,182 -8,162" stroke="#120900" strokeWidth="10" fill="none" strokeLinecap="round"/>
            <path d="M100,170 Q140,138 162,120" stroke="#120900" strokeWidth="11" fill="none" strokeLinecap="round"/>
          </svg>
          <div style={{ position:'absolute', top:132, left:126, animation:'jbOwlSway 4.5s ease-in-out infinite', transformOrigin:'50% 100%' }}>
            <svg width="52" height="65" viewBox="0 0 52 65">
              <ellipse cx="26" cy="46" rx="17" ry="19" fill="#7B5C22"/>
              <ellipse cx="26" cy="53" rx="11" ry="13" fill="#E8C97A"/>
              <circle cx="26" cy="24" r="19" fill="#7B5C22"/>
              <polygon points="19,11 14,1 23,9" fill="#5a4012"/><polygon points="33,11 38,1 29,9" fill="#5a4012"/>
              <circle cx="17" cy="24" r="9.5" fill="#E8C97A"/><circle cx="35" cy="24" r="9.5" fill="#E8C97A"/>
              <g style={{ transformBox:'fill-box',transformOrigin:'center',animation:'jbOwlBlink2 5.5s ease-in-out infinite' }}><circle cx="17" cy="24" r="7" fill="#2d1e0e"/><circle cx="14.5" cy="21" r="2.2" fill="white"/></g>
              <g style={{ transformBox:'fill-box',transformOrigin:'center',animation:'jbOwlBlink2 5.5s ease-in-out 0.18s infinite' }}><circle cx="35" cy="24" r="7" fill="#2d1e0e"/><circle cx="32.5" cy="21" r="2.2" fill="white"/></g>
              <polygon points="26,27 21,35 31,35" fill="#e08000"/>
            </svg>
          </div>
        </div>
        {Array.from({length:12}).map((_,i) => { const dx=(noise(i+1,70)-35).toFixed(1); const dy=(noise(i+2,70)-35).toFixed(1); const s=3+noise(i,4); return <span key={i} style={{ position:'absolute', left:`${noise(i,80)+5}%`, top:`${noise(i+8,75)+10}%`, width:s, height:s, borderRadius:'50%', background:'radial-gradient(circle,#d4ff80,#88ff44)', boxShadow:`0 0 ${5+noise(i,7)}px rgba(150,255,70,.9)`, ['--dx' as any]:`${dx}px`, ['--dy' as any]:`${dy}px`, animation:`jbFirefly ${3+noise(i+3,4)}s ease-in-out ${-noise(i+1,5)}s infinite` }}/>; })}
        {Array.from({length:8}).map((_,i) => (<span key={i} style={{ position:'absolute', left:`${noise(i,95)+2}%`, top:0, fontSize:10+noise(i,8), animation:`jbSakura ${6+noise(i,5)}s linear ${-noise(i,7)}s infinite` }}>🍃</span>))}
      </>)}

      {/* ══════════════ MAGIC FOREST ══════════════ */}
      {type === 'mushroom_forest' && (<>
        {Array.from({length:5}).map((_,i) => (<div key={i} style={{ position:'absolute', bottom:`${i*6}%`, left:'-10%', width:'120%', height:60, background:'rgba(0,180,100,.04)', filter:'blur(20px)', borderRadius:'50%', animation:`jbMist ${7+noise(i+2,5)}s ease-in-out ${-noise(i,6)}s infinite` }}/>))}
        {[{left:'12%',col:'rgba(0,220,100,.18)'},{left:'42%',col:'rgba(80,255,180,.15)'},{left:'70%',col:'rgba(0,200,80,.18)'},{left:'84%',col:'rgba(100,255,160,.13)'}].map((g,i)=>(
          <div key={i} style={{ position:'absolute', bottom:'10%', left:g.left, width:60, height:60, borderRadius:'50%', background:g.col, filter:'blur(20px)', animation:`jbMushroomGlw ${2.5+i*0.6}s ease-in-out ${i*0.8}s infinite` }}/>
        ))}
        {[{l:'8%',cc:'#E84545',bc:'#EDD5A3'},{l:'32%',cc:'#7B3F14',bc:'#EDD5A3'},{l:'58%',cc:'#E84545',bc:'#EDD5A3'},{l:'78%',cc:'#8B2BE2',bc:'#E8D5A3'}].map((m,i)=>(
          <div key={i} style={{ position:'absolute', bottom:'8%', left:m.l, animation:`jbMushroomBob ${2.2+i*0.4}s ease-in-out ${i*0.7}s infinite` }}>
            <svg width="42" height="56" viewBox="0 0 42 56"><rect x="14" y="32" width="14" height="22" rx="4" fill={m.bc}/><ellipse cx="21" cy="32" rx="21" ry="15" fill={m.cc}/><circle cx="14" cy="25" r="4" fill="white" opacity="0.85"/><circle cx="25" cy="23" r="3.2" fill="white" opacity="0.85"/><circle cx="27" cy="32" r="2.5" fill="white" opacity="0.85"/></svg>
          </div>
        ))}
        {Array.from({length:16}).map((_,i) => { const s=2.5+noise(i,3.5); return <span key={i} style={{ position:'absolute', left:`${noise(i,92)+4}%`, bottom:`${noise(i,30)+5}%`, width:s, height:s, borderRadius:'50%', background:'radial-gradient(circle,#b0ffcc,#50ff90)', boxShadow:`0 0 ${5+noise(i,6)}px rgba(80,255,140,.7)`, willChange:'transform', animation:`jbSporeUp ${4+noise(i+3,4)}s ease-out ${-noise(i,5)}s infinite` }}/>; })}
      </>)}

      {/* ══════════════ DEEP OCEAN ══════════════ */}
      {type === 'underwater' && (<>
        {[{l:'5%',w:120},{l:'35%',w:90},{l:'60%',w:140},{l:'80%',w:80}].map((c,i)=>(<div key={i} style={{ position:'absolute', top:0, left:c.l, width:c.w, height:80, background:'rgba(60,140,220,.08)', borderRadius:'50%', filter:'blur(22px)', animation:`jbAurora ${5+i*2}s ease-in-out ${-i*1.5}s infinite` }}/>))}
        {[{top:'38%',col:'#FF6B6B',dur:8,dl:0},{top:'52%',col:'#4D9DE0',dur:11,dl:2},{top:'65%',col:'#FFE033',dur:7,dl:1},{top:'46%',col:'#FF85C0',dur:9,dl:3.5}].map((f,i)=>(
          <div key={i} style={{ position:'absolute', top:f.top, left:'5%', animation:`jbFishDrift ${f.dur}s ease-in-out ${f.dl}s infinite` }}>
            <svg width="42" height="26" viewBox="0 0 42 26"><polygon points="36,13 44,5 44,21" fill={f.col}/><ellipse cx="20" cy="13" rx="17" ry="10" fill={f.col}/><circle cx="11" cy="9" r="3.5" fill="white"/><circle cx="10" cy="9" r="2" fill="#222"/></svg>
          </div>
        ))}
        {Array.from({length:18}).map((_,i) => { const s=4+noise(i,9); return <span key={i} style={{ position:'absolute', bottom:`${noise(i,30)+5}%`, left:`${noise(i,90)+5}%`, width:s, height:s, borderRadius:'50%', border:'1.5px solid rgba(100,180,255,.5)', background:'rgba(255,255,255,.18)', animation:`jbBubbleDrift ${3.5+noise(i+2,4)}s ease-out ${-noise(i,5)}s infinite` }}/>; })}
        <div style={{ position:'absolute', bottom:0, left:0, right:0, height:35, background:'linear-gradient(180deg,rgba(20,60,120,0) 0%,rgba(10,40,90,.6) 100%)' }}/>
        <span style={{ position:'absolute', bottom:'3%', left:'18%', fontSize:18, opacity:.65 }}>🐚</span>
        <span style={{ position:'absolute', bottom:'2.5%', left:'62%', fontSize:16, opacity:.6 }}>⭐</span>
        <span style={{ position:'absolute', bottom:'4%', right:'12%', fontSize:20, opacity:.6 }}>🌿</span>
      </>)}

      {/* ══════════════ METEOR SHOWER ══════════════ */}
      {type === 'shooting_stars' && (<>
        {Array.from({length:50}).map((_,i) => { const s=1+noise(i,2); return <span key={i} style={{ position:'absolute', left:`${noise(i,100)}%`, top:`${noise(i+9,100)}%`, width:s, height:s, borderRadius:'50%', background:'#fff', animation:`jbStarBlink ${1.5+noise(i+4,4)}s ease-in-out ${-noise(i,5)}s infinite` }}/>; })}
        {Array.from({length:6}).map((_,i) => (<div key={i} style={{ position:'absolute', top:`${5+i*8}%`, right:`${noise(i+5,25)+5}%`, width:110, height:2, background:'linear-gradient(90deg,rgba(255,255,255,.95),transparent)', borderRadius:2, animation:`jbShootMeteor ${6+i*3.5}s linear ${i*2.8}s infinite`, transform:'rotate(-32deg)' }}/>))}
        <div style={{ position:'absolute', top:'5%', left:'8%', width:65, height:65, borderRadius:'50%', background:'radial-gradient(circle at 38% 38%,#fffadc,#e6d280 60%,#c0a840)', boxShadow:'0 0 22px 6px rgba(220,200,80,.28)', animation:'jbMoonGlow 6s ease-in-out infinite', zIndex:2 }}/>
      </>)}

      {/* ══════════════ AUTUMN FOREST ══════════════ */}
      {type === 'autumn_forest' && (<>
        <div style={{ position:'absolute', top:0, left:'15%', width:'70%', height:180, background:'radial-gradient(ellipse,rgba(240,130,20,.18),transparent)', filter:'blur(30px)', zIndex:0 }}/>
        {Array.from({length:4}).map((_,i) => (<div key={i} style={{ position:'absolute', bottom:`${i*5}%`, left:'-10%', width:'120%', height:55, background:'rgba(180,120,60,.06)', filter:'blur(16px)', borderRadius:'50%', animation:`jbMist ${7+noise(i+2,5)}s ease-in-out ${-noise(i,6)}s infinite` }}/>))}
        {[{l:'5%',w:22,h:200},{l:'20%',w:16,h:160},{l:'72%',w:18,h:185},{l:'86%',w:24,h:210}].map((tr,i)=>(<div key={i} style={{ position:'absolute', bottom:0, left:tr.l, width:tr.w, height:tr.h, background:'#0d0500', borderRadius:'4px 4px 0 0', zIndex:1 }}/>))}
        {Array.from({length:24}).map((_,i) => { const leaves=['🍂','🍁','🍃']; return <span key={i} style={{ position:'absolute', left:`${noise(i,95)+2}%`, top:0, fontSize:10+noise(i,10), animation:`jbAutumnLeaf ${5+noise(i+4,7)}s linear ${-noise(i,9)}s infinite`, zIndex:2 }}>{leaves[i%3]}</span>; })}
      </>)}

      {/* ══════════════ SUNRISE DRIFT ══════════════ */}
      {type === 'hot_balloon' && (<>
        {[{t:'15%',l:'5%',w:110},{t:'8%',l:'60%',w:90},{t:'28%',l:'30%',w:80}].map((c,i)=>(
          <div key={i} style={{ position:'absolute', top:c.t, left:c.l, animation:`jbCloudDrift ${9+i*3}s ease-in-out ${i*2}s infinite`, zIndex:1 }}>
            <svg width={c.w} height={Math.round(c.w*.5)} viewBox={`0 0 ${c.w} ${Math.round(c.w*.5)}`}>
              <ellipse cx={c.w/2} cy={Math.round(c.w*.38)} rx={c.w/2-4} ry={Math.round(c.w*.18)} fill="white" opacity="0.8"/>
              <ellipse cx={Math.round(c.w*.32)} cy={Math.round(c.w*.3)} rx={Math.round(c.w*.22)} ry={Math.round(c.w*.2)} fill="white" opacity="0.8"/>
              <ellipse cx={Math.round(c.w*.68)} cy={Math.round(c.w*.28)} rx={Math.round(c.w*.2)} ry={Math.round(c.w*.18)} fill="white" opacity="0.8"/>
            </svg>
          </div>
        ))}
        <div style={{ position:'absolute', top:'12%', left:'28%', animation:'jbBalloonFloat 8s ease-in-out infinite', zIndex:3 }}>
          <svg width="90" height="130" viewBox="0 0 90 130">
            <ellipse cx="45" cy="52" rx="40" ry="46" fill="#FF5757"/>
            <path d="M5,52 Q45,-6 85,52" fill="#FFCC00" opacity="0.9"/>
            <ellipse cx="34" cy="52" rx="6" ry="46" fill="rgba(255,255,255,0.12)"/>
            <ellipse cx="56" cy="52" rx="5" ry="46" fill="rgba(0,0,0,0.08)"/>
            <line x1="35" y1="97" x2="30" y2="116" stroke="#8B6A1A" strokeWidth="1.5" strokeLinecap="round"/>
            <line x1="55" y1="97" x2="60" y2="116" stroke="#8B6A1A" strokeWidth="1.5" strokeLinecap="round"/>
            <line x1="35" y1="97" x2="45" y2="109" stroke="#8B6A1A" strokeWidth="1.5" strokeLinecap="round"/>
            <line x1="55" y1="97" x2="45" y2="109" stroke="#8B6A1A" strokeWidth="1.5" strokeLinecap="round"/>
            <rect x="30" y="109" width="30" height="21" rx="5" fill="#8B6A1A"/>
            <line x1="35" y1="109" x2="35" y2="130" stroke="#5D4512" strokeWidth="1.2"/>
            <line x1="45" y1="109" x2="45" y2="130" stroke="#5D4512" strokeWidth="1.2"/>
            <line x1="55" y1="109" x2="55" y2="130" stroke="#5D4512" strokeWidth="1.2"/>
          </svg>
        </div>
        {Array.from({length:4}).map((_,i)=>(<div key={i} style={{ position:'absolute', top:`${12+i*8}%`, left:'-15%', animation:`jbBirdFly ${8+i*3}s linear ${i*4}s infinite`, fontSize:16, zIndex:2 }}>🕊️</div>))}
        <div style={{ position:'absolute', bottom:'26%', right:'14%', width:70, height:70, borderRadius:'50%', background:'radial-gradient(circle,#ffe066,#ffb800 60%,rgba(255,160,0,.3))', boxShadow:'0 0 40px 12px rgba(255,180,0,.35)', zIndex:0 }}/>
      </>)}

      {/* ══════════════ SNOW GLOBE ══════════════ */}
      {type === 'snow_globe' && (<>
        <div style={{ position:'absolute', top:'30%', left:'20%', width:'60%', height:'40%', background:'radial-gradient(ellipse,rgba(255,230,180,.22),transparent)', filter:'blur(30px)', animation:'jbGlobeGlow 5s ease-in-out infinite', zIndex:0 }}/>
        {Array.from({length:30}).map((_,i) => { const s=3+noise(i,5); const fl=['❄','❅','❆','·']; return <span key={i} style={{ position:'absolute', left:`${noise(i,100)}%`, top:0, fontSize:s, color:'rgba(255,255,255,0.75)', animation:`jbSnowSlow ${5+noise(i+5,6)}s linear ${-noise(i+2,7)}s infinite` }}>{fl[i%4]}</span>; })}
        <div style={{ position:'absolute', bottom:0, left:0, right:0, height:50, background:'linear-gradient(180deg,rgba(255,255,255,0) 0%,rgba(255,255,255,0.45) 100%)' }}/>
        <div style={{ position:'absolute', bottom:'10%', left:'33%', zIndex:2 }}>
          <svg width="52" height="62" viewBox="0 0 52 62"><polygon points="26,2 4,60 48,60" fill="#3A7D44"/><polygon points="26,18 8,60 44,60" fill="#2d6138"/><rect x="22" y="55" width="8" height="10" rx="2" fill="#5D3A1A"/></svg>
        </div>
        <div style={{ position:'absolute', bottom:'10%', left:'56%', zIndex:2 }}>
          <svg width="38" height="48" viewBox="0 0 38 48"><polygon points="19,2 3,47 35,47" fill="#4A8F5A"/><rect x="16" y="43" width="6" height="8" rx="1.5" fill="#5D3A1A"/></svg>
        </div>
        <div style={{ position:'absolute', bottom:'24%', left:'33%', width:52, height:14, background:'rgba(255,255,255,.5)', borderRadius:'50%', filter:'blur(4px)', zIndex:3 }}/>
      </>)}

      {/* ══════════════ LANTERN FESTIVAL ══════════════ */}
      {type === 'lantern_sky' && (<>
        {Array.from({length:30}).map((_,i) => { const s=1+noise(i,2); return <span key={i} style={{ position:'absolute', left:`${noise(i,100)}%`, top:`${noise(i+9,80)}%`, width:s, height:s, borderRadius:'50%', background:'#fff', animation:`jbStarBlink ${2+noise(i+4,3)}s ease-in-out ${-noise(i,4)}s infinite` }}/>; })}
        <div style={{ position:'absolute', top:'6%', right:'8%', width:60, height:60, borderRadius:'50%', background:'radial-gradient(circle at 38% 38%,#fffadc,#e8d880 60%,#c8b060)', boxShadow:'0 0 22px 5px rgba(220,200,80,.25)', animation:'jbMoonGlow 5s ease-in-out infinite', zIndex:2 }}/>
        {Array.from({length:8}).map((_,i) => { const sz=18+noise(i,16); return (
          <div key={i} style={{ position:'absolute', bottom:`${noise(i,20)+5}%`, left:`${noise(i,90)+5}%`, animation:`jbLanternRise ${8+noise(i+3,7)}s ease-in ${-noise(i,10)}s infinite`, zIndex:3 }}>
            <span style={{ fontSize:sz, animation:`jbLanternSway ${2+noise(i,2)}s ease-in-out ${-noise(i,2)}s infinite`, display:'inline-block', filter:`drop-shadow(0 0 ${5+noise(i,8)}px rgba(255,160,50,.7))` }}>🏮</span>
          </div>
        ); })}
      </>)}

      {/* ── Cozy: warm café with rising steam ── */}
      {type === 'cozy_cafe' && (<>
        <div style={{ position:'absolute', bottom:'-8%', left:'50%', transform:'translateX(-50%)', width:'140%', height:'42%', background:'radial-gradient(ellipse at 50% 100%, rgba(255,180,90,0.20), transparent 70%)' }}/>
        {/* the mug */}
        <div style={{ position:'absolute', bottom:'14%', left:'50%', transform:'translateX(-50%)', fontSize:64, filter:'drop-shadow(0 4px 12px rgba(0,0,0,0.5))' }}>☕</div>
        {Array.from({length:7}).map((_,i)=>{ const x=44+noise(i,12); return (
          <span key={i} style={{ position:'absolute', bottom:'30%', left:`${x}%`, width:5, height:34, borderRadius:'40%', background:'linear-gradient(transparent, rgba(255,238,214,0.5))', filter:'blur(2px)', animation:`jbSteamRise ${3+noise(i+2,2.5)}s ease-out ${-noise(i,3)}s infinite` }}/>
        ); })}
      </>)}

      {/* ── Cozy: raindrops sliding down a windowpane ── */}
      {type === 'rain_window' && (<>
        <div style={{ position:'absolute', inset:0, background:'radial-gradient(ellipse at 30% 20%, rgba(120,170,220,0.10), transparent 60%)' }}/>
        {Array.from({length:26}).map((_,i)=>{ const s=3+noise(i,5); return (
          <span key={i} style={{ position:'absolute', left:`${noise(i,100)}%`, top:0, width:s, height:s*2.4, borderRadius:'50% 50% 50% 50%/60% 60% 40% 40%', background:'rgba(180,210,245,0.30)', boxShadow:'0 0 4px rgba(180,210,245,0.25)', animation:`jbDropSlide ${5+noise(i+4,6)}s linear ${-noise(i,7)}s infinite` }}/>
        ); })}
        {Array.from({length:14}).map((_,i)=>{ const s=2+noise(i,3); return (
          <span key={`d${i}`} style={{ position:'absolute', left:`${noise(i+3,100)}%`, top:`${noise(i+5,100)}%`, width:s, height:s, borderRadius:'50%', background:'rgba(190,215,245,0.22)' }}/>
        ); })}
      </>)}

      {/* ── Cozy: dandelion seeds drifting up ── */}
      {type === 'dandelion' && (<>
        {Array.from({length:16}).map((_,i)=>{ const dx=(noise(i,60)-30); return (
          <span key={i} style={{ position:'absolute', bottom:'-4%', left:`${noise(i,100)}%`, fontSize:11+noise(i,8), ['--dx' as any]:`${dx}px`, animation:`jbSeedDrift ${9+noise(i+2,7)}s linear ${-noise(i,9)}s infinite` }}>🌱</span>
        ); })}
        {Array.from({length:10}).map((_,i)=>{ const dx=(noise(i+4,50)-25); return (
          <span key={`p${i}`} style={{ position:'absolute', bottom:'-4%', left:`${noise(i+6,100)}%`, ['--dx' as any]:`${dx}px`, width:4, height:4, borderRadius:'50%', background:'rgba(255,255,255,0.8)', boxShadow:'0 0 4px rgba(255,255,255,0.6)', animation:`jbSeedDrift ${8+noise(i,6)}s linear ${-noise(i+2,8)}s infinite` }}/>
        ); })}
      </>)}

      {/* ── Cozy: glowing jellyfish drifting upward ── */}
      {type === 'jellyfish' && (<>
        {Array.from({length:9}).map((_,i)=>{ const sz=26+noise(i,26); const hue=i%2?'#8fd4ff':'#c9a0ff'; return (
          <div key={i} style={{ position:'absolute', bottom:'-10%', left:`${noise(i,92)+2}%`, animation:`jbJellyRise ${11+noise(i+2,9)}s linear ${-noise(i,11)}s infinite` }}>
            <div style={{ animation:`jbJellyPulse ${2.4+noise(i,1.6)}s ease-in-out infinite` }}>
              <div style={{ width:sz, height:sz*0.72, borderRadius:'50% 50% 42% 42%', background:`radial-gradient(circle at 50% 30%, ${hue}, ${hue}44)`, boxShadow:`0 0 ${10+noise(i,10)}px ${hue}88` }}/>
              {Array.from({length:4}).map((_,j)=>(
                <span key={j} style={{ position:'absolute', top:'62%', left:`${20+j*20}%`, width:2, height:sz*0.7, background:`linear-gradient(${hue}aa, transparent)`, borderRadius:2 }}/>
              ))}
            </div>
          </div>
        ); })}
      </>)}

      {/* ── Cozy: boba bubbles rising ── */}
      {type === 'boba' && (<>
        {Array.from({length:22}).map((_,i)=>{ const s=8+noise(i,16); const cols=['#6b4a3a','#c98b6b','#3a2820','#8a5a44']; return (
          <span key={i} style={{ position:'absolute', bottom:'-6%', left:`${noise(i,100)}%`, width:s, height:s, borderRadius:'50%', background:`radial-gradient(circle at 35% 30%, rgba(255,255,255,0.6), ${cols[i%cols.length]})`, animation:`jbBobaUp ${8+noise(i+2,7)}s linear ${-noise(i,8)}s infinite` }}/>
        ); })}
      </>)}

      {/* ── Cozy: little cabin with a glowing window and gentle snow ── */}
      {type === 'cozy_cabin' && (<>
        {Array.from({length:30}).map((_,i)=>{ const s=1+noise(i,2); return <span key={i} style={{ position:'absolute', left:`${noise(i,100)}%`, top:`${noise(i+9,60)}%`, width:s, height:s, borderRadius:'50%', background:'#fff', animation:`jbStarBlink ${2+noise(i+4,3)}s ease-in-out ${-noise(i,4)}s infinite` }}/>; })}
        {Array.from({length:18}).map((_,i)=>{ const s=2+noise(i,3); return <span key={`s${i}`} style={{ position:'absolute', left:`${noise(i+2,100)}%`, top:0, width:s, height:s, borderRadius:'50%', background:'rgba(255,255,255,0.8)', animation:`jbSnowSlow ${7+noise(i+5,6)}s linear ${-noise(i,7)}s infinite` }}/>; })}
        <div style={{ position:'absolute', bottom:'12%', left:'50%', transform:'translateX(-50%)', fontSize:60, filter:'drop-shadow(0 4px 10px rgba(0,0,0,0.6))' }}>🏡</div>
        <div style={{ position:'absolute', bottom:'22%', left:'50%', transform:'translateX(-50%)', width:34, height:34, borderRadius:'50%', background:'radial-gradient(circle, rgba(255,196,117,0.6), transparent 70%)', animation:'jbWindowGlow 3.5s ease-in-out infinite' }}/>
      </>)}

      {/* ── Cozy: string of warm fairy lights ── */}
      {type === 'fairy_lights' && (<>
        <svg style={{ position:'absolute', top:0, left:0, width:'100%', height:60 }} preserveAspectRatio="none" viewBox="0 0 100 30">
          <path d="M0 6 Q 12 22 25 8 T 50 8 T 75 8 T 100 6" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="0.5"/>
        </svg>
        {Array.from({length:12}).map((_,i)=>{ const cols=['#ffd27a','#ff9ec7','#9ad0ff','#c6f7a0']; const top=8+(i%2?10:0)+noise(i,4); return (
          <span key={i} style={{ position:'absolute', top:`${top}px`, left:`${5+i*8}%`, width:9, height:9, borderRadius:'50%', background:cols[i%cols.length], boxShadow:`0 0 10px ${cols[i%cols.length]}`, animation:`jbLightTwinkle ${1.6+noise(i,1.8)}s ease-in-out ${-noise(i,2)}s infinite` }}/>
        ); })}
      </>)}

      {/* ── Cozy: koi swimming across a pond with ripples ── */}
      {type === 'koi_pond' && (<>
        {[0,1,2,3].map(i=>(
          <span key={i} style={{ position:'absolute', top:`${18+i*20}%`, left:0, fontSize:26+noise(i,12), filter:'drop-shadow(0 2px 6px rgba(0,0,0,0.5))', animation:`jbKoiSwim ${14+noise(i+2,10)}s linear ${-noise(i,12)}s infinite` }}>🐟</span>
        ))}
        {Array.from({length:7}).map((_,i)=>(
          <span key={`r${i}`} style={{ position:'absolute', top:`${noise(i,90)}%`, left:`${noise(i+3,90)}%`, width:30, height:30, borderRadius:'50%', border:'1.5px solid rgba(150,210,240,0.4)', animation:`jbRipple ${3+noise(i,3)}s ease-out ${-noise(i,4)}s infinite` }}/>
        ))}
      </>)}

      {/* ── Cozy: bunny on a glowing moon ── */}
      {type === 'moon_bunny' && (<>
        {Array.from({length:34}).map((_,i)=>{ const s=1+noise(i,2); return <span key={i} style={{ position:'absolute', left:`${noise(i,100)}%`, top:`${noise(i+9,100)}%`, width:s, height:s, borderRadius:'50%', background:'#fff', animation:`jbStarBlink ${1.8+noise(i+4,3)}s ease-in-out ${-noise(i,4)}s infinite` }}/>; })}
        <div style={{ position:'absolute', top:'16%', left:'50%', transform:'translateX(-50%)', width:120, height:120, borderRadius:'50%', background:'radial-gradient(circle at 40% 38%, #fdf3c8, #e7d590 62%, #cbb96e)', boxShadow:'0 0 50px 14px rgba(245,232,150,0.28)', animation:'jbMoonGlow 5s ease-in-out infinite' }}/>
        <div style={{ position:'absolute', top:'21%', left:'50%', transform:'translateX(-50%)', fontSize:40, animation:'jbBunnyBob 3.5s ease-in-out infinite' }}>🐰</div>
      </>)}

      {/* ── Cozy: sleepy cat by a warm lamp with drifting zzz ── */}
      {type === 'sleepy_cat' && (<>
        <div style={{ position:'absolute', bottom:'-6%', left:'50%', transform:'translateX(-50%)', width:'120%', height:'40%', background:'radial-gradient(ellipse at 50% 100%, rgba(255,170,120,0.18), transparent 70%)' }}/>
        <div style={{ position:'absolute', bottom:'16%', left:'52%', fontSize:56, filter:'drop-shadow(0 4px 10px rgba(0,0,0,0.55))' }}>🐱</div>
        {['💤','😴','💤'].map((z,i)=>(
          <span key={i} style={{ position:'absolute', bottom:'34%', left:`${58+i*3}%`, fontSize:14+i*3, animation:`jbZzz ${3.4+i*0.6}s ease-out ${-i*1.1}s infinite` }}>{z}</span>
        ))}
        <div style={{ position:'absolute', bottom:'18%', left:'26%', fontSize:38, filter:'drop-shadow(0 0 16px rgba(255,196,117,0.6))' }}>🏮</div>
      </>)}

      {/* ═══════════ Islamic animated backgrounds ═══════════ */}

      {type === 'mosque_night' && (<>
        {Array.from({ length: 34 }).map((_, i) => { const s=1+noise(i,2); return <span key={i} style={{ position:'absolute', left:`${noise(i,100)}%`, top:`${noise(i+9,62)}%`, width:s, height:s, borderRadius:'50%', background:'#fff', animation:`jbTwinkle ${1.5+noise(i+4,3)}s ease-in-out ${-noise(i,4)}s infinite` }}/>; })}
        <div style={{ position:'absolute', top:'8%', right:'13%', fontSize:60, animation:'jbCrescentGlow 5s ease-in-out infinite' }}>🌙</div>
        <svg viewBox="0 0 400 150" preserveAspectRatio="xMidYMax slice" style={{ position:'absolute', bottom:0, left:0, width:'100%', height:'42%' }}>
          <g fill="#02040c">
            <rect x="0" y="118" width="400" height="32"/>
            <rect x="48" y="48" width="12" height="78"/><circle cx="54" cy="44" r="7"/>
            <rect x="340" y="48" width="12" height="78"/><circle cx="346" cy="44" r="7"/>
            <path d="M150 126 V78 a50 50 0 0 1 100 0 V126 Z"/>
            <path d="M200 20 a44 44 0 0 1 44 58 H156 A44 44 0 0 1 200 20 Z"/>
            <rect x="196" y="8" width="8" height="18"/>
            <rect x="108" y="92" width="36" height="34"/><path d="M126 74 a18 18 0 0 1 18 18 H108 a18 18 0 0 1 18 -18Z"/>
            <rect x="256" y="92" width="36" height="34"/><path d="M274 74 a18 18 0 0 1 18 18 H256 a18 18 0 0 1 18 -18Z"/>
          </g>
        </svg>
        <div style={{ position:'absolute', bottom:'0', left:'50%', transform:'translateX(-50%)', width:'90%', height:'30%', background:'radial-gradient(ellipse at 50% 100%, rgba(120,170,255,0.16), transparent 70%)' }}/>
      </>)}

      {type === 'crescent_glow' && (<>
        {Array.from({ length: 50 }).map((_, i) => { const s=1+noise(i,2.4); return <span key={i} style={{ position:'absolute', left:`${noise(i,100)}%`, top:`${noise(i+9,100)}%`, width:s, height:s, borderRadius:'50%', background:'#fff', animation:`jbTwinkle ${1.4+noise(i+4,3)}s ease-in-out ${-noise(i,4)}s infinite` }}/>; })}
        <div style={{ position:'absolute', top:'14%', left:'50%', transform:'translateX(-50%)', fontSize:96, animation:'jbCrescentGlow 5s ease-in-out infinite' }}>🌙</div>
      </>)}

      {type === 'ramadan_lantern' && (<>
        {Array.from({ length: 24 }).map((_, i) => { const s=1+noise(i,2); return <span key={i} style={{ position:'absolute', left:`${noise(i,100)}%`, top:`${noise(i+9,55)}%`, width:s, height:s, borderRadius:'50%', background:'#ffd9a0', animation:`jbTwinkle ${1.6+noise(i+4,3)}s ease-in-out ${-noise(i,4)}s infinite` }}/>; })}
        {[14,38,62,86].map((x,i)=>(
          <div key={i} style={{ position:'absolute', top:'-2%', left:`${x}%`, transformOrigin:'top center', animation:`jbLampSway ${3.2+i*0.5}s ease-in-out ${-i*0.6}s infinite` }}>
            <div style={{ width:1.5, height:`${12+noise(i,10)}vh`, background:'rgba(255,220,150,0.35)', margin:'0 auto' }}/>
            <div style={{ fontSize:34+ (i%2)*8, filter:'drop-shadow(0 0 14px rgba(255,180,90,0.75))', animation:`jbLampGlow ${2.4+i*0.4}s ease-in-out infinite` }}>🏮</div>
          </div>
        ))}
      </>)}

      {type === 'kaaba_tawaf' && (<>
        {Array.from({ length: 30 }).map((_, i) => { const s=1+noise(i,2); return <span key={i} style={{ position:'absolute', left:`${noise(i,100)}%`, top:`${noise(i+9,58)}%`, width:s, height:s, borderRadius:'50%', background:'#fff', animation:`jbTwinkle ${1.5+noise(i+4,3)}s ease-in-out ${-noise(i,4)}s infinite` }}/>; })}
        <div style={{ position:'absolute', bottom:'22%', left:'50%', width:200, height:200, transform:'translate(-50%,-50%)', borderRadius:'50%', border:'2px dashed rgba(250,225,150,0.35)', animation:'jbTawafRing 18s linear infinite' }}/>
        <div style={{ position:'absolute', bottom:'22%', left:'50%', width:130, height:130, transform:'translate(-50%,-50%)', borderRadius:'50%', border:'1px solid rgba(250,225,150,0.2)', animation:'jbGeoSpinRev 24s linear infinite' }}/>
        <div style={{ position:'absolute', bottom:'10%', left:'50%', transform:'translateX(-50%)', fontSize:58, filter:'drop-shadow(0 0 18px rgba(250,220,140,0.5))' }}>🕋</div>
      </>)}

      {type === 'geo_pattern' && (<>
        <svg viewBox="0 0 100 100" style={{ position:'absolute', top:'42%', left:'50%', width:'70%', height:'70%', transform:'translate(-50%,-50%)', opacity:0.5, animation:'jbGeoSpin 40s linear infinite' }}>
          <g fill="none" stroke="rgba(120,230,180,0.6)" strokeWidth="0.8">
            <rect x="22" y="22" width="56" height="56"/>
            <rect x="22" y="22" width="56" height="56" transform="rotate(45 50 50)"/>
            <circle cx="50" cy="50" r="40"/><circle cx="50" cy="50" r="28"/>
          </g>
        </svg>
        <svg viewBox="0 0 100 100" style={{ position:'absolute', top:'42%', left:'50%', width:'44%', height:'44%', transform:'translate(-50%,-50%)', opacity:0.6, animation:'jbGeoSpinRev 28s linear infinite' }}>
          <g fill="none" stroke="rgba(160,245,205,0.7)" strokeWidth="1">
            <rect x="28" y="28" width="44" height="44"/>
            <rect x="28" y="28" width="44" height="44" transform="rotate(45 50 50)"/>
          </g>
        </svg>
        {Array.from({ length: 24 }).map((_, i) => { const s=1+noise(i,2); return <span key={i} style={{ position:'absolute', left:`${noise(i,100)}%`, top:`${noise(i+9,100)}%`, width:s, height:s, borderRadius:'50%', background:'rgba(140,240,190,0.8)', animation:`jbGlitter ${2+noise(i+4,3)}s ease-in-out ${-noise(i,4)}s infinite` }}/>; })}
      </>)}

      {type === 'bismillah' && (<>
        {Array.from({ length: 28 }).map((_, i) => { const s=1+noise(i,2); return <span key={i} style={{ position:'absolute', left:`${noise(i,100)}%`, top:`${noise(i+9,100)}%`, width:s, height:s, borderRadius:'50%', background:'#fff', animation:`jbTwinkle ${1.6+noise(i+4,3)}s ease-in-out ${-noise(i,4)}s infinite` }}/>; })}
        <div style={{ position:'absolute', top:'40%', left:'50%', transform:'translate(-50%,-50%)', fontSize:84, color:'#f5e6a0', animation:'jbCalligGlow 4.5s ease-in-out infinite' }}>﷽</div>
      </>)}

      {type === 'fajr_dawn' && (<>
        <div style={{ position:'absolute', bottom:'26%', left:'50%', width:120, height:120, transform:'translateX(-50%)', borderRadius:'50%', background:'radial-gradient(circle, rgba(255,210,150,0.95), rgba(255,170,110,0.5) 55%, transparent 72%)', animation:'jbSunRise 7s ease-in-out infinite' }}/>
        <svg viewBox="0 0 400 150" preserveAspectRatio="xMidYMax slice" style={{ position:'absolute', bottom:0, left:0, width:'100%', height:'40%' }}>
          <g fill="#1a0e1c">
            <rect x="0" y="120" width="400" height="30"/>
            <rect x="300" y="36" width="14" height="90"/><path d="M307 22 a20 20 0 0 1 20 60 H287 a20 20 0 0 1 20 -60Z"/><rect x="303" y="12" width="8" height="12"/>
            <path d="M168 126 V86 a40 40 0 0 1 80 0 V126Z"/><path d="M208 40 a34 34 0 0 1 34 46 H174 a34 34 0 0 1 34 -46Z"/>
          </g>
        </svg>
      </>)}

      {type === 'desert_night' && (<>
        {Array.from({ length: 36 }).map((_, i) => { const s=1+noise(i,2); return <span key={i} style={{ position:'absolute', left:`${noise(i,100)}%`, top:`${noise(i+9,55)}%`, width:s, height:s, borderRadius:'50%', background:'#fff', animation:`jbTwinkle ${1.5+noise(i+4,3)}s ease-in-out ${-noise(i,4)}s infinite` }}/>; })}
        <div style={{ position:'absolute', top:'10%', left:'18%', fontSize:52, animation:'jbCrescentGlow 5s ease-in-out infinite' }}>🌙</div>
        {Array.from({ length: 3 }).map((_, i) => (
          <span key={i} style={{ position:'absolute', top:`${8+i*12}%`, right:`${16+i*10}%`, width:2, height:2, borderRadius:'50%', background:'#fff', boxShadow:'0 0 6px 1px #fff', animation:`jbShootMeteor ${5+i*2}s ease-in ${-i*2.5}s infinite` }}/>
        ))}
        <div style={{ position:'absolute', bottom:0, left:'-10%', width:'70%', height:'26%', background:'#0a0a16', borderRadius:'50% 50% 0 0 / 100% 100% 0 0' }}/>
        <div style={{ position:'absolute', bottom:0, right:'-14%', width:'80%', height:'20%', background:'#060610', borderRadius:'50% 50% 0 0 / 100% 100% 0 0' }}/>
      </>)}

      {type === 'palm_oasis' && (<>
        {Array.from({ length: 30 }).map((_, i) => { const s=1+noise(i,2); return <span key={i} style={{ position:'absolute', left:`${noise(i,100)}%`, top:`${noise(i+9,55)}%`, width:s, height:s, borderRadius:'50%', background:'#fff', animation:`jbTwinkle ${1.5+noise(i+4,3)}s ease-in-out ${-noise(i,4)}s infinite` }}/>; })}
        <div style={{ position:'absolute', top:'9%', right:'14%', fontSize:50, animation:'jbCrescentGlow 5s ease-in-out infinite' }}>🌙</div>
        {[10,78,40].map((x,i)=>(
          <div key={i} style={{ position:'absolute', bottom:'4%', left:`${x}%`, fontSize:54+i*10, transformOrigin:'bottom center', filter:'brightness(0.25)', animation:`jbPalmSway ${4+i*0.7}s ease-in-out ${-i*0.5}s infinite` }}>🌴</div>
        ))}
        <div style={{ position:'absolute', bottom:0, left:0, width:'100%', height:'14%', background:'linear-gradient(180deg,transparent,rgba(10,30,45,0.8))' }}/>
      </>)}

      {type === 'nur_light' && (<>
        <div style={{ position:'absolute', top:'-30%', left:'50%', width:'140%', height:'120%', transform:'translate(-50%,-50%)', background:'conic-gradient(from 0deg at 50% 50%, transparent 0deg, rgba(250,235,170,0.10) 8deg, transparent 16deg, rgba(250,235,170,0.10) 24deg, transparent 32deg, rgba(250,235,170,0.10) 40deg, transparent 48deg)', animation:'jbRaySpin 60s linear infinite' }}/>
        <div style={{ position:'absolute', top:'-8%', left:'50%', transform:'translateX(-50%)', width:'70%', height:'40%', background:'radial-gradient(ellipse at 50% 0%, rgba(250,235,170,0.4), transparent 70%)', animation:'jbRayPulse 5s ease-in-out infinite' }}/>
        {Array.from({ length: 16 }).map((_, i) => { const s=2+noise(i,3); return <span key={i} style={{ position:'absolute', left:`${noise(i,100)}%`, bottom:'-5%', width:s, height:s, borderRadius:'50%', background:'rgba(250,230,160,0.9)', boxShadow:'0 0 8px 1px rgba(250,230,160,0.6)', animation:`jbGoldFloat ${7+noise(i+4,6)}s linear ${-noise(i,6)}s infinite` }}/>; })}
      </>)}

      {type === 'green_dome' && (<>
        {Array.from({ length: 30 }).map((_, i) => { const s=1+noise(i,2); return <span key={i} style={{ position:'absolute', left:`${noise(i,100)}%`, top:`${noise(i+9,58)}%`, width:s, height:s, borderRadius:'50%', background:'#dfffce', animation:`jbTwinkle ${1.5+noise(i+4,3)}s ease-in-out ${-noise(i,4)}s infinite` }}/>; })}
        <div style={{ position:'absolute', top:'12%', left:'16%', fontSize:40, animation:'jbCrescentGlow 5s ease-in-out infinite' }}>🌙</div>
        <svg viewBox="0 0 400 160" preserveAspectRatio="xMidYMax slice" style={{ position:'absolute', bottom:0, left:0, width:'100%', height:'44%', animation:'jbDomeGlow 5s ease-in-out infinite' }}>
          <g fill="#0a7a4a">
            <rect x="0" y="128" width="400" height="32"/>
            <rect x="150" y="70" width="100" height="58"/>
            <path d="M150 72 a50 46 0 0 1 100 0Z"/>
            <rect x="196" y="40" width="8" height="18"/><circle cx="200" cy="36" r="6" fill="#f5e6a0"/>
            <rect x="120" y="86" width="14" height="42"/><path d="M127 72 a12 12 0 0 1 12 14 H115 a12 12 0 0 1 12 -14Z"/>
            <rect x="266" y="86" width="14" height="42"/><path d="M273 72 a12 12 0 0 1 12 14 H261 a12 12 0 0 1 12 -14Z"/>
          </g>
        </svg>
      </>)}

    </div>
  );
};
