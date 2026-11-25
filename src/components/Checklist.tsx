import type { ItemChecklist } from "../modules/tipos";

export type EstadoItem = "" | "cumple" | "no-cumple" | "na";

export interface RespuestaItem {
  estado: EstadoItem;
  observacion: string;
  fotos: string[]; // data URL JPEG reducidas
}

interface Props {
  items: ItemChecklist[];
  respuestas: Record<string, RespuestaItem>;
  onCambio: (r: Record<string, RespuestaItem>) => void;
}

const vacia = (): RespuestaItem => ({ estado: "", observacion: "", fotos: [] });

/** Reduce una foto a 1280 px de lado mayor y la guarda como JPEG para no llenar el celular. */
export function reducirFoto(archivo: File, lado = 1280, calidad = 0.7): Promise<string> {
  return new Promise((ok, mal) => {
    const url = URL.createObjectURL(archivo);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, lado / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      ok(c.toDataURL("image/jpeg", calidad));
    };
    img.onerror = mal;
    img.src = url;
  });
}

export default function Checklist({ items, respuestas, onCambio }: Props) {
  const set = (id: string, cambio: Partial<RespuestaItem>) =>
    onCambio({ ...respuestas, [id]: { ...(respuestas[id] ?? vacia()), ...cambio } });

  return (
    <ul className="checklist">
      {items.map((it) => {
        const r = respuestas[it.id] ?? vacia();
        return (
          <li key={it.id} className={`item estado-${r.estado || "pendiente"}`}>
            <div className="item-cab">
              <div>
                <h4>{it.titulo}</h4>
                <p>{it.descripcion}</p>
              </div>
              <div className="estados" role="radiogroup" aria-label={`Estado de ${it.titulo}`}>
                {([["cumple", "Cumple"], ["no-cumple", "No cumple"], ["na", "N/A"]] as const).map(([v, t]) => (
                  <button key={v} role="radio" aria-checked={r.estado === v} className={r.estado === v ? "activo " + v : v} onClick={() => set(it.id, { estado: r.estado === v ? "" : v })}>{t}</button>
                ))}
              </div>
            </div>
            <textarea placeholder="Observaciones" value={r.observacion} onChange={(e) => set(it.id, { observacion: e.target.value })} rows={2} />
            <div className="fotos">
              {r.fotos.map((f, i) => (
                <figure key={i}>
                  <img src={f} alt={`Foto ${i + 1} de ${it.titulo}`} />
                  <button className="quitar" aria-label="Quitar foto" onClick={() => set(it.id, { fotos: r.fotos.filter((_, k) => k !== i) })}>×</button>
                </figure>
              ))}
              <label className="agregar-foto">
                + Foto
                <input type="file" accept="image/*" capture="environment" hidden onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) set(it.id, { fotos: [...r.fotos, await reducirFoto(f)] });
                  e.target.value = "";
                }} />
              </label>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
