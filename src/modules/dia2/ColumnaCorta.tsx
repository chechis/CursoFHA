import { useState } from "react";
import { Link } from "react-router-dom";
import { columnaCorta } from "../../engine/planta";
import EtiquetaCalculo from "../../components/EtiquetaCalculo";
import CampoNumero from "../../components/CampoNumero";

export default function ColumnaCorta() {
  const [H, setH] = useState(3.5);
  const [a, setA] = useState(1.2);
  const [lado, setLado] = useState(40); // cm, en la dirección del sismo
  const aEf = Math.min(a, H - 0.3);
  const c = columnaCorta(H, aEf);
  const esbeltez = (c.libre * 100) / lado; // lu / h
  const corta = esbeltez < 4;
  const esc = 90; // px por m
  const base = 40 + H * esc;
  const topLibre = 40, finLibre = base - aEf * esc; // tramo libre en el dibujo

  return (
    <div className="simulador">
      <div className="panel-controles">
        <CampoNumero etiqueta="Altura de la columna" valor={H} min={2.5} max={5} paso={0.1} unidad="m" onCambio={setH} />
        <CampoNumero etiqueta="Altura del antepecho pegado" valor={aEf} min={0} max={Math.round((H - 0.3) * 10) / 10} paso={0.1} unidad="m" onCambio={setA} />
        <CampoNumero etiqueta="Lado de la columna (dirección del sismo)" valor={lado} min={20} max={80} paso={5} unidad="cm" onCambio={setLado} />
        <svg viewBox={`0 0 320 ${base + 30}`} className="dibujo-corta" role="img" aria-label={`Columna de ${H} m con antepecho de ${aEf.toFixed(1)} m`}>
          <line x1={10} x2={310} y1={base} y2={base} stroke="#2E3A46" strokeWidth={4} />
          <rect x={60} y={40 - 14} width={200} height={14} fill="#2E3A46" />
          <rect x={90} y={40} width={30} height={H * esc} fill="#8A9BA8" />
          {aEf > 0 && <rect x={120} y={finLibre} width={150} height={aEf * esc} fill="#E8730C" />}
          {aEf > 0 && <text x={195} y={finLibre + (aEf * esc) / 2 + 5} textAnchor="middle" fill="#fff" fontSize={14} fontWeight={700}>Antepecho {aEf.toFixed(1)} m</text>}
          {corta && aEf > 0 && (
            // grietas diagonales de cortante dentro del tramo libre
            <>
              <line x1={93} y1={topLibre + (finLibre - topLibre) * 0.25} x2={117} y2={topLibre + (finLibre - topLibre) * 0.55} stroke="#C0392B" strokeWidth={3} />
              <line x1={93} y1={topLibre + (finLibre - topLibre) * 0.45} x2={117} y2={topLibre + (finLibre - topLibre) * 0.75} stroke="#C0392B" strokeWidth={3} />
            </>
          )}
          <line x1={40} x2={40} y1={topLibre} y2={finLibre} stroke="#2E3A46" strokeWidth={1.5} markerEnd="url(#f)" markerStart="url(#f)" />
          <text x={30} y={(topLibre + finLibre) / 2} textAnchor="end" fontSize={13} fill="#2E3A46" transform={`rotate(-90 30 ${(topLibre + finLibre) / 2})`}>libre {c.libre.toFixed(2)} m</text>
          <defs><marker id="f" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto-start-reverse"><path d="M0 0 L6 3 L0 6 Z" fill="#2E3A46" /></marker></defs>
        </svg>
      </div>
      <div className="panel-resultados">
        <div className="datos grandes">
          <div className="dato"><b>×{c.rigidez.toFixed(1)}</b><span>más rígida: atrae mucha más fuerza sísmica</span></div>
          <div className="dato"><b>+{Math.round((c.cortante - 1) * 100)} %</b><span>de cortante de diseño Ve = (Mpr sup + Mpr inf) / lu (ACI 318-19, 18.7.6.1.1)</span></div>
          <div className={`dato ${corta ? "mal" : ""}`}>
            <b>lu/h = {esbeltez.toFixed(1)}</b>
            <span>{corta ? "Columna corta (lu/h < 4): riesgo de falla por corte, frágil y sin aviso" : "lu/h ≥ 4: la columna trabaja a flexión en su altura libre"}</span>
          </div>
        </div>
        <EtiquetaCalculo info={c.ref} />
        <EtiquetaCalculo info={{ etiqueta: "didactica", fuente: "lu/h < 4 como señal de columna corta: práctica común, no es un límite de ACI" }} />
        <h3>Qué hace el inspector</h3>
        <ul>
          <li>Revisar antepechos y muros bajos pegados a columnas que no estén en los planos estructurales.</li>
          <li>Exigir la junta u holgura entre muro y columna que indique el calculista.</li>
          <li>Si el antepecho es parte del diseño, verificar estribos cerrados a corta separación en toda la altura libre.</li>
        </ul>
        <Link className="boton btn-sec" to={`/dia/1?h=refuerzo&lu=${Math.round(c.libre * 100)}`}>
          Revisar el refuerzo de esta columna con lu = {Math.round(c.libre * 100)} cm (Día 1)
        </Link>
      </div>
    </div>
  );
}
