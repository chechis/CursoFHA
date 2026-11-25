import { useState } from "react";
import { aceptarCilindros, aceptarNucleos } from "../../engine/aceptacion";
import EtiquetaCalculo from "../../components/EtiquetaCalculo";

const leer = (t: string) =>
  t
    .split(/[\s,;]+/)
    .map((x) => Number(x.replace(",", ".")))
    .filter((x) => Number.isFinite(x) && x > 0);

export default function AceptacionConcreto() {
  const [fc, setFc] = useState(280);
  const [txtCil, setTxtCil] = useState("210 215 205");
  const [txtNuc, setTxtNuc] = useState("");
  const cil = leer(txtCil), nuc = leer(txtNuc);
  const rc = cil.length ? aceptarCilindros(fc, cil) : null;
  const rn = nuc.length ? aceptarNucleos(fc, nuc) : null;

  return (
    <div className="aceptacion">
      <label className="campo">
        <span>f'c especificado</span>
        <input type="number" value={fc} min={100} max={700} step={5} onChange={(e) => setFc(Number(e.target.value))} />
        <small>kg/cm²</small>
      </label>

      <section className="tarjeta">
        <h3>1. Ensayos de cilindros</h3>
        <p className="ayuda">Escribe cada ensayo en orden (promedio de 2 cilindros de 15 × 30 cm), separados por espacios o comas.</p>
        <textarea value={txtCil} onChange={(e) => setTxtCil(e.target.value)} rows={2} />
        {rc && (
          <div className={`veredicto ${rc.cumple ? "ok" : "mal"}`}>
            <b>{rc.cumple ? "Cumple el criterio de aceptación" : "No cumple: hay que investigar"}</b>
            <ul>
              <li className={rc.criterioA ? "ok" : "mal"}>
                (a) Promedios de 3 consecutivos ≥ {fc}: {rc.promediosMoviles.length ? rc.promediosMoviles.map((p) => p.toFixed(0)).join(", ") : "faltan ensayos"}
              </li>
              <li className={rc.criterioB ? "ok" : "mal"}>
                (b) Ningún ensayo menor que {rc.limiteIndividual.toFixed(0)} kg/cm²{rc.ensayosBajos.length ? `: ensayo(s) ${rc.ensayosBajos.map((i) => i + 1).join(", ")} por debajo` : ""}
              </li>
            </ul>
            {rc.nota && <p className="nota">{rc.nota}</p>}
            <EtiquetaCalculo info={rc.ref} />
          </div>
        )}
      </section>

      <section className="tarjeta">
        <h3>2. Núcleos extraídos (si los cilindros no cumplen)</h3>
        <p className="ayuda">Mínimo 3 núcleos por zona dudosa, con laboratorio acreditado.</p>
        <textarea value={txtNuc} onChange={(e) => setTxtNuc(e.target.value)} rows={2} placeholder="Ej.: 245 238 251" />
        {rn && (
          <div className={`veredicto ${rn.cumple ? "ok" : "mal"}`}>
            <b>{rn.cumple ? "El concreto en sitio se considera adecuado" : "No cumple: pasar a la revisión del proyectista"}</b>
            <ul>
              <li className={rn.promedio >= rn.limitePromedio ? "ok" : "mal"}>Promedio {rn.promedio.toFixed(0)} ≥ 0.85 f'c = {rn.limitePromedio.toFixed(0)}</li>
              <li className={rn.minimo >= rn.limiteIndividual ? "ok" : "mal"}>Mínimo {rn.minimo.toFixed(0)} ≥ 0.75 f'c = {rn.limiteIndividual.toFixed(0)}</li>
            </ul>
            {rn.nota && <p className="nota">{rn.nota}</p>}
            <EtiquetaCalculo info={rn.ref} />
          </div>
        )}
      </section>
      <p className="nota">El esclerómetro sirve para ubicar zonas dudosas, no para aceptar el concreto.</p>
    </div>
  );
}
