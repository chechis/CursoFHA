export interface Serie {
  nombre: string;
  puntos: { x: number; y: number }[];
  color: string;
  grosor?: number;
  punteada?: boolean;
}

export interface Marcador {
  nombre: string;
  x: number;
  y: number;
  color: string;
}

interface Props {
  series: Serie[];
  marcadores?: Marcador[];
  tituloX: string;
  tituloY: string;
  alto?: number;
}

function pasos(min: number, max: number, n = 6) {
  const crudo = (max - min) / n;
  const mag = Math.pow(10, Math.floor(Math.log10(crudo)));
  const norm = crudo / mag;
  const paso = (norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10) * mag;
  const ini = Math.floor(min / paso) * paso;
  const fin = Math.ceil(max / paso) * paso;
  const out: number[] = [];
  for (let v = ini; v <= fin + paso / 2; v += paso) out.push(Math.round(v * 1e6) / 1e6);
  return out;
}

/** Gráfica de líneas X-Y en SVG, sin dependencias. */
export default function GraficaXY({ series, marcadores = [], tituloX, tituloY, alto = 420 }: Props) {
  const W = 640, H = alto, L = 64, R = 16, T = 16, B = 52;
  const xs = [...series.flatMap((s) => s.puntos.map((p) => p.x)), ...marcadores.map((m) => m.x), 0];
  const ys = [...series.flatMap((s) => s.puntos.map((p) => p.y)), ...marcadores.map((m) => m.y), 0];
  const tx = pasos(Math.min(...xs), Math.max(...xs) * 1.05);
  const ty = pasos(Math.min(...ys), Math.max(...ys) * 1.05);
  const x0 = tx[0], x1 = tx[tx.length - 1], y0 = ty[0], y1 = ty[ty.length - 1];
  const sx = (x: number) => L + ((x - x0) / (x1 - x0)) * (W - L - R);
  const sy = (y: number) => T + (1 - (y - y0) / (y1 - y0)) * (H - T - B);

  return (
    <figure className="grafica">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${tituloY} contra ${tituloX}`}>
        {ty.map((v) => (
          <g key={"y" + v}>
            <line x1={L} x2={W - R} y1={sy(v)} y2={sy(v)} className={v === 0 ? "eje-cero" : "rejilla"} />
            <text x={L - 8} y={sy(v) + 4} textAnchor="end" className="tick">{v}</text>
          </g>
        ))}
        {tx.map((v) => (
          <g key={"x" + v}>
            <line y1={T} y2={H - B} x1={sx(v)} x2={sx(v)} className={v === 0 ? "eje-cero" : "rejilla"} />
            <text x={sx(v)} y={H - B + 18} textAnchor="middle" className="tick">{v}</text>
          </g>
        ))}
        {series.map((s) => (
          <polyline
            key={s.nombre}
            points={s.puntos.map((p) => `${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(" ")}
            fill="none"
            stroke={s.color}
            strokeWidth={s.grosor ?? 3}
            strokeDasharray={s.punteada ? "8 6" : undefined}
            strokeLinejoin="round"
          />
        ))}
        {marcadores.map((m) => (
          <g key={m.nombre}>
            <circle cx={sx(m.x)} cy={sy(m.y)} r={7} fill={m.color} stroke="#fff" strokeWidth={2} />
            <text x={sx(m.x) + 10} y={sy(m.y) - 8} className="etiqueta-punto">{m.nombre}</text>
          </g>
        ))}
        <text x={(L + W - R) / 2} y={H - 10} textAnchor="middle" className="titulo-eje">{tituloX}</text>
        <text x={14} y={(T + H - B) / 2} textAnchor="middle" className="titulo-eje" transform={`rotate(-90 14 ${(T + H - B) / 2})`}>{tituloY}</text>
      </svg>
      <figcaption className="leyenda">
        {series.map((s) => (
          <span key={s.nombre}><i style={{ background: s.color }} />{s.nombre}</span>
        ))}
      </figcaption>
    </figure>
  );
}
