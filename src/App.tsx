import { HashRouter, NavLink, Route, Routes } from "react-router-dom";
import Inicio from "./pages/Inicio";
import Dia from "./pages/Dia";
import Inspecciones from "./pages/Inspecciones";
import InspeccionPagina from "./pages/Inspeccion";
import Acerca from "./pages/Acerca";

function Cabecera() {
  return (
    <header className="cabecera">
      <NavLink to="/" className="marca">
        <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" width={32} height={32} />
        <span>Supervisor Estructural<small>¿Qué pasaría si…?</small></span>
      </NavLink>
      <nav>
        <NavLink to="/" end>Inicio</NavLink>
        <NavLink to="/inspecciones">Inspecciones</NavLink>
        <NavLink to="/acerca">Acerca</NavLink>
      </nav>
    </header>
  );
}

export default function App() {
  return (
    <HashRouter>
      <Cabecera />
      <main>
          <Routes>
            <Route path="/" element={<Inicio />} />
            <Route path="/dia/:n" element={<Dia />} />
            <Route path="/inspecciones" element={<Inspecciones />} />
            <Route path="/inspeccion/:id" element={<InspeccionPagina />} />
            <Route path="/acerca" element={<Acerca />} />
          </Routes>
      </main>
      <footer className="pie">Apoyo para inspectores de campo · No sustituye el criterio del calculista</footer>
    </HashRouter>
  );
}
