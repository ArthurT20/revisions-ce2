// Horloge à aiguilles dessinée (lecture de l'heure).

export function ClockFace({ h, m, size = 200 }: { h: number; m: number; size?: number }) {
  const c = 100;
  const angle = (deg: number) => ((deg - 90) * Math.PI) / 180;
  const hourDeg = ((h % 12) + m / 60) * 30;
  const minuteDeg = m * 6;
  const hand = (deg: number, len: number) => ({ x: c + len * Math.cos(angle(deg)), y: c + len * Math.sin(angle(deg)) });
  const hh = hand(hourDeg, 46);
  const mm = hand(minuteDeg, 72);
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" role="img" aria-label="Horloge à aiguilles">
      <circle cx={c} cy={c} r="96" fill="#FFFFFF" stroke="#1F2A44" strokeWidth="3" />
      {Array.from({ length: 60 }, (_, i) => {
        const big = i % 5 === 0;
        const a = hand(i * 6, big ? 84 : 89);
        const b = hand(i * 6, 93);
        return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={big ? '#1F2A44' : '#C5CCDD'} strokeWidth={big ? 2.5 : 1} />;
      })}
      {Array.from({ length: 12 }, (_, i) => {
        const p = hand((i + 1) * 30, 70);
        return <text key={i} x={p.x} y={p.y + 6} textAnchor="middle" fontSize="17" fontWeight="700" fill="#1F2A44" fontFamily="Nunito, sans-serif">{i + 1}</text>;
      })}
      <line x1={c} y1={c} x2={hh.x} y2={hh.y} stroke="#1F2A44" strokeWidth="7" strokeLinecap="round" />
      <line x1={c} y1={c} x2={mm.x} y2={mm.y} stroke="#2F5BEA" strokeWidth="4" strokeLinecap="round" />
      <circle cx={c} cy={c} r="6" fill="#1F2A44" />
    </svg>
  );
}
