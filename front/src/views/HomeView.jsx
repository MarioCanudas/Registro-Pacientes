import React, { useEffect, useState } from "react";
import {
  listarTutores,
  obtenerResumenGeneral,
  verificarSalud,
} from "../services/api";
import {
  ErrorState,
  LoadingState,
  TimeSeriesChart,
} from "../components/StatusViews";
import {
  IconActivity,
  IconArrowRight,
  IconBaby,
  IconBarChart,
  IconPlus,
  IconShield,
  IconStethoscope,
  IconUsers,
} from "../components/Icons";

export default function HomeView({ rolActivo, onNavigate }) {
  const [salud, setSalud] = useState(null);
  const [resumen, setResumen] = useState(null);
  const [serieConsultas, setSerieConsultas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  const cargarInicio = async () => {
    setCargando(true);
    setError(null);
    try {
      const [saludRes, resumenRes, tutoresRes] = await Promise.all([
        verificarSalud(),
        obtenerResumenGeneral(),
        listarTutores({ skip: 0, limit: 100 }),
      ]);
      setSalud(saludRes);
      setResumen(resumenRes);

      // Construir serie de tiempo de ingresos por fecha (consultas + cirugías)
      const acumuladoPorFecha = new Map();
      (tutoresRes.items || []).forEach((exp) => {
        (exp.pacientes || []).forEach((pac) => {
          (pac.consultas || []).forEach((con) => {
            if (con.fecha && con.pago?.cantidad) {
              acumuladoPorFecha.set(
                con.fecha,
                (acumuladoPorFecha.get(con.fecha) || 0) +
                  Number(con.pago.cantidad)
              );
            }
          });
          (pac.cirugias || []).forEach((cir) => {
            if (cir.fecha && cir.pago?.cantidad) {
              acumuladoPorFecha.set(
                cir.fecha,
                (acumuladoPorFecha.get(cir.fecha) || 0) +
                  Number(cir.pago.cantidad)
              );
            }
          });
        });
      });

      const puntos = Array.from(acumuladoPorFecha.entries())
        .map(([fecha, valor]) => ({ fecha, valor: Math.round(valor) }))
        .sort((a, b) => a.fecha.localeCompare(b.fecha));
      setSerieConsultas(puntos);
    } catch (err) {
      setError(
        err.message || "No se pudo cargar el estado inicial del consultorio."
      );
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarInicio();
  }, []);

  const opcionesProyecto = [
    {
      id: "tutores",
      titulo: "Expedientes de Tutores",
      rolSugerido: "Secretaria / Doctora",
      descripcion:
        "Alta de nuevos expedientes familiares, búsqueda por nombre o padecimiento, consulta integral y actualización de datos.",
      accion: "Abrir Expedientes",
      Icono: IconUsers,
      tono: "teal",
    },
    {
      id: "pacientes",
      titulo: "Pacientes Pediátricos",
      rolSugerido: "Secretaria / Doctora",
      descripcion:
        "Consulta del padrón infantil por edad o género, ficha clínica individual, registro de hermanos y actualización de datos.",
      accion: "Ver Pacientes",
      Icono: IconBaby,
      tono: "sky",
    },
    {
      id: "consultas",
      titulo: "Consultas y Recetas",
      rolSugerido: "Doctora / Secretaria",
      descripcion:
        "Registro de motivos de visita, diagnóstico clínico, medicamentos recetados, notas médicas y control de pagos y facturas.",
      accion: "Ir a Consultas",
      Icono: IconStethoscope,
      tono: "emerald",
    },
    {
      id: "cirugias",
      titulo: "Registro de Cirugías",
      rolSugerido: "Doctora / Secretaria",
      descripcion:
        "Seguimiento de intervenciones quirúrgicas por paciente, control de anestesia, especialista responsable y cobros.",
      accion: "Ir a Cirugías",
      Icono: IconActivity,
      tono: "indigo",
    },
    {
      id: "analisis",
      titulo: "Análisis Clínico e Ingresos",
      rolSugerido: "Doctora / Administración",
      descripcion:
        "Indicadores demográficos, padecimientos más frecuentes, resumen quirúrgico e ingresos brutos y netos por forma de pago.",
      accion: "Ver Reportes",
      Icono: IconBarChart,
      tono: "amber",
    },
  ];

  return (
    <div className="view-container">
      {/* Banner clínico de bienvenida */}
      <section className="hero-banner">
        <div className="hero-content">
          <span className="badge badge-role">
            {rolActivo === "doctora"
              ? "Sesión activa · Doctora (Atención Clínica)"
              : "Sesión activa · Secretaria (Recepción y Cobros)"}
          </span>
          <h2>Panel del Consultorio Pediátrico</h2>
          <p>
            Administra de forma ágil, ordenada y segura los expedientes
            familiares, fichas pediátricas, historial de consultas, recetas,
            cirugías y reportes clínicos del consultorio.
          </p>
        </div>
        <div className="hero-actions">
          <button
            type="button"
            className="btn btn-hero-primary"
            onClick={() => onNavigate("tutores")}
          >
            <IconPlus size={16} />
            Nuevo Expediente
          </button>
          <button
            type="button"
            className="btn btn-outline-light"
            onClick={() => onNavigate("consultas")}
          >
            <IconStethoscope size={16} />
            Registrar Consulta
          </button>
        </div>
      </section>

      {/* Estado de carga / error / indicadores */}
      {cargando ? (
        <LoadingState mensaje="Obteniendo indicadores generales del consultorio..." />
      ) : error ? (
        <ErrorState mensaje={error} onRetry={cargarInicio} />
      ) : (
        <>
          <section className="kpi-grid" aria-label="Indicadores generales">
            <div className="kpi-card">
              <div className="kpi-top">
                <span className="kpi-label">Estado del Servicio</span>
                <span className="kpi-icon kpi-icon-emerald">
                  <IconShield size={18} />
                </span>
              </div>
              <strong className="kpi-value text-success">
                {salud?.status === "ok" ? "Operativo" : "Sin conexión"}
              </strong>
              <small className="kpi-caption">
                Expedientes clínicos disponibles
              </small>
            </div>

            <div className="kpi-card">
              <div className="kpi-top">
                <span className="kpi-label">Tutores Registrados</span>
                <span className="kpi-icon kpi-icon-teal">
                  <IconUsers size={18} />
                </span>
              </div>
              <strong className="kpi-value">
                {resumen?.total_tutores ?? 0}
              </strong>
              <small className="kpi-caption">
                Expedientes familiares activos
              </small>
            </div>

            <div className="kpi-card">
              <div className="kpi-top">
                <span className="kpi-label">Pacientes Pediátricos</span>
                <span className="kpi-icon kpi-icon-sky">
                  <IconBaby size={18} />
                </span>
              </div>
              <strong className="kpi-value">
                {resumen?.total_pacientes ?? 0}
              </strong>
              <small className="kpi-caption">
                Edad prom. {resumen?.edad_promedio ?? 0} años ·{" "}
                {resumen?.pacientes_femeninos ?? 0} F /{" "}
                {resumen?.pacientes_masculinos ?? 0} M
              </small>
            </div>

            <div className="kpi-card">
              <div className="kpi-top">
                <span className="kpi-label">Actividad Clínica</span>
                <span className="kpi-icon kpi-icon-indigo">
                  <IconActivity size={18} />
                </span>
              </div>
              <strong className="kpi-value">
                {(resumen?.total_consultas ?? 0) +
                  (resumen?.total_cirugias ?? 0)}
              </strong>
              <small className="kpi-caption">
                {resumen?.total_consultas ?? 0} consultas y{" "}
                {resumen?.total_cirugias ?? 0} cirugías
              </small>
            </div>
          </section>

          <TimeSeriesChart
            titulo="Evolución de Ingresos Clínicos por Fecha"
            subtitulo="Ingresos registrados en consultas médicas y procedimientos quirúrgicos"
            puntos={serieConsultas}
            prefijoValor="$"
            color="#0f766e"
          />
        </>
      )}

      {/* Módulos del consultorio */}
      <section className="section-block">
        <div className="section-header">
          <div>
            <h3>Módulos del Consultorio</h3>
            <p className="text-muted">
              Selecciona el área de trabajo para consultar expedientes, aplicar
              filtros o registrar nueva información clínica.
            </p>
          </div>
        </div>

        <div className="module-cards-grid">
          {opcionesProyecto.map(
            ({ id, titulo, rolSugerido, descripcion, accion, Icono, tono }) => (
              <article key={id} className="card module-card">
                <div className="module-card-top">
                  <div className="module-card-head">
                    <span className={`module-icon module-icon-${tono}`}>
                      <Icono size={20} />
                    </span>
                    <span className="badge badge-neutral">{rolSugerido}</span>
                  </div>
                  <h4>{titulo}</h4>
                  <p>{descripcion}</p>
                </div>
                <div className="module-card-footer">
                  <button
                    type="button"
                    className="btn btn-soft-primary btn-block"
                    onClick={() => onNavigate(id)}
                  >
                    <span>{accion}</span>
                    <IconArrowRight size={15} />
                  </button>
                </div>
              </article>
            )
          )}
        </div>
      </section>
    </div>
  );
}
