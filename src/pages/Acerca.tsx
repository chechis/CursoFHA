export default function Acerca() {
  return (
    <div className="acerca">
      <h1>Acerca de esta aplicación</h1>
      <p>
        Herramienta del curso <b>Supervisión Estructural Avanzada</b> para inspectores de campo del FHA Guatemala.
        Reúne los simuladores «¿Qué pasaría si…?», los árboles de decisión y las listas de verificación de los cinco días del curso.
      </p>
      <h2>Cómo leer los resultados</h2>
      <ul>
        <li><span className="etiqueta etiqueta-normativa">Verificación normativa</span> Revisiones según ACI 318-19, comprobadas con pruebas automáticas contra casos resueltos.</li>
        <li><span className="etiqueta etiqueta-didactica">Didáctico</span> Modelos simplificados para entender el comportamiento. No son una revisión de diseño.</li>
      </ul>
      <h2>Aviso</h2>
      <p>
        La aplicación ayuda al inspector a detectar, documentar y preguntar. No sustituye el dictamen del calculista responsable,
        que es quien decide aceptar, reforzar o demoler.
      </p>
      <h2>Datos</h2>
      <p>Las inspecciones, fotos y notas se guardan solo en este dispositivo. Funciona sin internet una vez instalada.</p>
      <p className="nota">Autor del curso: MSc. Ing. Julio César Alvarez Guillén · Col. 15888</p>
    </div>
  );
}
