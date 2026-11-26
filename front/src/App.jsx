import React, { useEffect, useState } from "react";
import {
  IS_DEMO_MODE,
  restaurarDatosEjemplo,
  verificarSalud,
} from "./services/api";
import {
  IconActivity,
  IconBaby,
  IconBarChart,
  IconCross,
  IconHome,
  IconStethoscope,
  IconUsers,
} from "./components/Icons";
import HomeView from "./views/HomeView";
import TutoresView from "./views/TutoresView";
import PacientesView from "./views/PacientesView";
import ConsultasView from "./views/ConsultasView";
import CirugiasView from "./views/CirugiasView";
import AnalisisView from "./views/AnalisisView";

const SECCIONES = [
  { id: "inicio", etiqueta: "Inicio", Icono: IconHome },
  { id: "tutores", etiqueta: "Tutores", Icono: IconUsers },
  { id: "pacientes", etiqueta: "Pacientes", Icono: IconBaby },
  { id: "consultas", etiqueta: "Consultas", Icono: IconStethoscope },
  { id: "cirugias", etiqueta: "Cirugías", Icono: IconActivity },
  { id: "analisis", etiqueta: "Análisis", Icono: IconBarChart },
];

export default function App() {
  const [seccionActiva, setSeccionActiva] = useState("inicio");
  const [rolActivo, setRolActivo] = useState("doctora");
  const [pacienteSeleccionadoId, setPacienteSeleccionadoId] = useState(null);
  const [versionDatos, setVersionDatos] = useState(0);
  const [estadoConexion, setEstadoConexion] = useState(
    IS_DEMO_MODE ? "demo" : "conectando"
  );

  useEffect(() => {
    if (IS_DEMO_MODE) {
      setEstadoConexion("demo");
      return;
    }
    let activo = true;
    verificarSalud()
      .then((res) => {
        if (activo) {
          setEstadoConexion(res?.status === "ok" ? "en_linea" : "sin_conexion");
        }
      })
      .catch(() => {
        if (activo) setEstadoConexion("sin_conexion");
      });
    return () => {
      activo = false;
    };
  }, [versionDatos]);

  const navegarAPacienteModulo = (moduloDestino, idPaciente) => {
    setPacienteSeleccionadoId(idPaciente);
    setSeccionActiva(moduloDestino);
  };

  const handleRestaurarDemo = () => {
    restaurarDatosEjemplo();
    setVersionDatos((v) => v + 1);
  };

  return (
    <div className="app-shell">
      {/* Encabezado Clínico Principal */}
      <header className="top-header">
        <div className="header-inner">
          <button
            type="button"
            className="header-brand"
            onClick={() => setSeccionActiva("inicio")}
          >
            <div className="brand-logo" aria-hidden="true">
              <IconCross size={20} />
            </div>
            <div className="brand-text">
              <h1>Pediatría Digital</h1>
              <span className="brand-subtitle">
                Consultorio Pediátrico · Expedientes Clínicos
              </span>
            </div>
          </button>

          <div className="header-controls">
            {/* Selector de Rol: Doctora / Secretaria */}
            <div
              className="role-switcher"
              role="group"
              aria-label="Perfil de usuario"
            >
              <button
                type="button"
                className={`role-btn ${rolActivo === "doctora" ? "active" : ""}`}
                onClick={() => setRolActivo("doctora")}
              >
                Doctora
              </button>
              <button
                type="button"
                className={`role-btn ${
                  rolActivo === "secretaria" ? "active" : ""
                }`}
                onClick={() => setRolActivo("secretaria")}
              >
                Secretaria
              </button>
            </div>

            {/* Estado de operación (sin exponer rutas ni URLs técnicas) */}
            {IS_DEMO_MODE ? (
              <div className="connection-pill demo-pill">
                <span className="status-dot dot-demo" aria-hidden="true" />
                <span>Modo demostración</span>
                <button
                  type="button"
                  className="btn-link"
                  onClick={handleRestaurarDemo}
                  title="Restaurar los expedientes de ejemplo originales"
                >
                  Restaurar
                </button>
              </div>
            ) : estadoConexion === "en_linea" ? (
              <div className="connection-pill online-pill">
                <span className="status-dot dot-online" aria-hidden="true" />
                <span>En línea</span>
              </div>
            ) : estadoConexion === "sin_conexion" ? (
              <div className="connection-pill offline-pill">
                <span className="status-dot dot-offline" aria-hidden="true" />
                <span>Sin conexión</span>
              </div>
            ) : (
              <div className="connection-pill demo-pill">
                <span className="status-dot dot-demo" aria-hidden="true" />
                <span>Conectando...</span>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Barra de Navegación Principal */}
      <nav className="main-nav" aria-label="Secciones principales">
        <div className="nav-inner">
          {SECCIONES.map(({ id, etiqueta, Icono }) => (
            <button
              key={id}
              type="button"
              className={`nav-tab ${seccionActiva === id ? "active" : ""}`}
              onClick={() => setSeccionActiva(id)}
            >
              <Icono size={16} />
              <span>{etiqueta}</span>
            </button>
          ))}
        </div>
      </nav>

      {/* Contenido Principal */}
      <main className="main-content" key={versionDatos}>
        {seccionActiva === "inicio" && (
          <HomeView
            rolActivo={rolActivo}
            onNavigate={(destino) => setSeccionActiva(destino)}
          />
        )}
        {seccionActiva === "tutores" && (
          <TutoresView onSelectPaciente={navegarAPacienteModulo} />
        )}
        {seccionActiva === "pacientes" && (
          <PacientesView
            pacienteInicialId={pacienteSeleccionadoId}
            onSelectPacienteModulo={navegarAPacienteModulo}
          />
        )}
        {seccionActiva === "consultas" && (
          <ConsultasView pacienteInicialId={pacienteSeleccionadoId} />
        )}
        {seccionActiva === "cirugias" && (
          <CirugiasView pacienteInicialId={pacienteSeleccionadoId} />
        )}
        {seccionActiva === "analisis" && <AnalisisView />}
      </main>

      <footer className="app-footer">
        <div className="footer-inner">
          <span>
            Pediatría Digital · Sistema de Gestión de Expedientes Clínicos
          </span>
          <span>
            Perfil activo:{" "}
            <strong>
              {rolActivo === "doctora"
                ? "Doctora (Atención Clínica)"
                : "Secretaria (Recepción y Cobros)"}
            </strong>
          </span>
        </div>
      </footer>
    </div>
  );
}
