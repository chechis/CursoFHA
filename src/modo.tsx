import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Modo = "clase" | "campo";

const Ctx = createContext<{ modo: Modo; setModo: (m: Modo) => void }>({ modo: "campo", setModo: () => {} });

/** Modo Clase: letra grande y casos del curso precargados. Modo Campo: pensado para el celular. */
export function ProveedorModo({ children }: { children: ReactNode }) {
  const [modo, setModo] = useState<Modo>(() => (localStorage.getItem("modo") as Modo) || "campo");
  useEffect(() => {
    localStorage.setItem("modo", modo);
    document.documentElement.dataset.modo = modo;
  }, [modo]);
  return <Ctx.Provider value={{ modo, setModo }}>{children}</Ctx.Provider>;
}

export const useModo = () => useContext(Ctx);
