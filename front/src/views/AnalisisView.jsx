import React, { useEffect, useState } from "react";
import {
  obtenerExpedientesPorTutor,
  obtenerIngresos,
  obtenerPadecimientosFrecuentes,
  obtenerResumenCirugias,
  obtenerResumenGeneral,
} from "../services/api";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../components/StatusViews";
import {
  IconActivity,
  IconBaby,
  IconCurrency,
  IconRefresh,
  IconUsers,
} from "../components/Icons";

export default function AnalisisView() {
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  const [resumenGeneral, setResumenGeneral] = useState(null);
  const [padecimientos, setPadecimientos] = useState([]);
  const [ingresos, setIngresos] = useState(null);
  const [cirugiasResumen, setCirugiasResumen] = useState([]);
  const [expedientesPorTutor, setExpedientesPorTutor] = useState([]);

  const [limitPadecimientos, setLimitPadecimientos] = useState(10);
  const [filtroPadecimiento, setFiltroPadecimiento] = useState("");
  const [filtroFormaPago, setFiltroFormaPago] = useState("");
  const [filtroTipoCirugia, setFiltroTipoCirugia] = useState("");
  const [filtroTutorResumen, setFiltroTutorResumen] = useState("");

  const cargarTodoAnalisis = async (lim = limitPadecimientos) => {
    setCargando(true);
    setError(null);
    try {
      const [resGen, resPad, resIng, resCir, resTut] = await Promise.all([
        obtenerResumenGeneral(),
        obtenerPadecimientosFrecuentes(lim),
        obtenerIngresos(),
        obtenerResumenCirugias(),
        obtenerExpedientesPorTutor(),
      ]);

      setResumenGeneral(resGen);
      setPadecimientos(resPad || []);
      setIngresos(resIng);
      setCirugiasResumen(resCir || []);
      setExpedientesPorTutor(resTut || []);
    } catch (err) {
      setError(
        err.message || "No fue posible cargar los reportes de análisis."
      );
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarTodoAnalisis(limitPadecimientos);
  }, []);

  const padecimientosFiltrados = padecimientos.filter((p) =>
    !filtroPadecimiento
      ? true
      : p.padecimiento.toLowerCase().includes(filtroPadecimiento.toLowerCase())
  );

  const formasPagoFiltradas = (ingresos?.por_forma_pago || []).filter((fp) =>
    !filtroFormaPago ? true : fp.forma_pago === filtroFormaPago
  );

  const cirugiasFiltradas = cirugiasResumen.filter((c) =>
    !filtroTipoCirugia
      ? true
      : c.tipo.toLowerCase().includes(filtroTipoCirugia.toLowerCase())
  );

  const tutoresFiltrados = expedientesPorTutor.filter((t) =>
    !filtroTutorResumen
      ? true
      : t.tutor.toLowerCase().includes(filtroTutorResumen.toLowerCase())
  );

  const formatoMoneda = (monto) =>
    `$${Number(monto || 0).toLocaleString("es-MX", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  return (
    <div className="view-container">
      <div className="section-header">
        <div>
          <h2>Panel de Análisis Clínico y Financiero</h2>
          <p className="text-muted">
            Indicadores demográficos, morbilidad frecuente, resumen quirúrgico e
            ingresos del consultorio.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-outline"
          disabled={cargando}
          onClick={() => cargarTodoAnalisis(limitPadecimientos)}
        >
          <IconRefresh size={15} />
          Actualizar Reportes
        </button>
      </div>

      {cargando ? (
        <LoadingState mensaje="Generando reportes clínicos y financieros del consultorio..." />
      ) : error ? (
        <ErrorState
          mensaje={error}
          onRetry={() => cargarTodoAnalisis(limitPadecimientos)}
        />
      ) : (
        <>

      {/* Indicadores Generales */}
      <section className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Tutores / Pacientes</span>
            <span className="kpi-icon kpi-icon-teal">
              <IconUsers size={18} />
            </span>
          </div>
          <strong className="kpi-value">
            {resumenGeneral?.total_tutores ?? 0} /{" "}
            {resumenGeneral?.total_pacientes ?? 0}
          </strong>
          <small className="kpi-caption">
            Expedientes familiares y pacientes activos
          </small>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Edad Promedio Pediátrica</span>
            <span className="kpi-icon kpi-icon-sky">
              <IconBaby size={18} />
            </span>
          </div>
          <strong className="kpi-value">
            {resumenGeneral?.edad_promedio ?? 0} años
          </strong>
          <small className="kpi-caption">
            Niñas (F): {resumenGeneral?.pacientes_femeninos ?? 0} · Niños (M):{" "}
            {resumenGeneral?.pacientes_masculinos ?? 0}
          </small>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Ingresos Netos</span>
            <span className="kpi-icon kpi-icon-emerald">
              <IconCurrency size={18} />
            </span>
          </div>
          <strong className="kpi-value text-success">
            {formatoMoneda(ingresos?.monto_neto_total)}
          </strong>
          <small className="kpi-caption">
            Bruto: {formatoMoneda(ingresos?.monto_bruto_total)} · Facturas:{" "}
            {ingresos?.total_facturas ?? 0}
          </small>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Consultas y Cirugías</span>
            <span className="kpi-icon kpi-icon-indigo">
              <IconActivity size={18} />
            </span>
          </div>
          <strong className="kpi-value">
            {resumenGeneral?.total_consultas ?? 0} /{" "}
            {resumenGeneral?.total_cirugias ?? 0}
          </strong>
          <small className="kpi-caption">
            Total operaciones: {ingresos?.total_operaciones ?? 0}
          </small>
        </div>
      </section>

      {/* Padecimientos frecuentes */}
      <section className="card">
        <div className="card-header">
          <div>
            <h3>Padecimientos y Motivos de Visita Más Frecuentes</h3>
            <p className="text-muted">
              Distribución de síntomas y motivos registrados en consultas
              pediátricas.
            </p>
          </div>
        </div>

        <div className="filters-bar">
          <div className="filter-group filter-grow">
            <label htmlFor="fa-pad">Filtrar padecimiento</label>
            <input
              id="fa-pad"
              type="text"
              placeholder="Ej. fiebre, tos..."
              value={filtroPadecimiento}
              onChange={(e) => setFiltroPadecimiento(e.target.value)}
            />
          </div>
          <div className="filter-group">
            <label htmlFor="fa-lim">Mostrar registros</label>
            <select
              id="fa-lim"
              value={limitPadecimientos}
              onChange={(e) => {
                const nuevoLim = Number(e.target.value);
                setLimitPadecimientos(nuevoLim);
                cargarTodoAnalisis(nuevoLim);
              }}
            >
              <option value={5}>Top 5</option>
              <option value={10}>Top 10</option>
              <option value={25}>Top 25</option>
            </select>
          </div>
        </div>

        {padecimientosFiltrados.length === 0 ? (
          <EmptyState
            titulo="Sin padecimientos para mostrar"
            mensaje="No hay motivos de visita que coincidan con el filtro."
          />
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Padecimiento / Motivo</th>
                  <th>Frecuencia (Consultas)</th>
                  <th>Pacientes Afectados</th>
                </tr>
              </thead>
              <tbody>
                {padecimientosFiltrados.map((p) => (
                  <tr key={p.padecimiento}>
                    <td className="cell-strong">{p.padecimiento}</td>
                    <td>{p.frecuencia}</td>
                    <td>{p.total_pacientes_afectados}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Ingresos por forma de pago */}
      <section className="card">
        <div className="card-header">
          <div>
            <h3>Ingresos Desglosados por Forma de Pago</h3>
            <p className="text-muted">
              Resumen financiero de consultas y cirugías considerando descuentos
              y facturación.
            </p>
          </div>
        </div>

        <div className="filters-bar">
          <div className="filter-group">
            <label htmlFor="fa-fpago">Filtrar por Forma de Pago</label>
            <select
              id="fa-fpago"
              value={filtroFormaPago}
              onChange={(e) => setFiltroFormaPago(e.target.value)}
            >
              <option value="">Todas las formas de pago</option>
              <option value="efectivo">Efectivo</option>
              <option value="tarjeta">Tarjeta</option>
              <option value="transferencia">Transferencia</option>
            </select>
          </div>
        </div>

        {formasPagoFiltradas.length === 0 ? (
          <EmptyState
            titulo="Sin ingresos para esa forma de pago"
            mensaje="No hay operaciones registradas con el método de pago seleccionado."
          />
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Forma de Pago</th>
                  <th>Total Operaciones</th>
                  <th>Monto Bruto</th>
                  <th>Monto Neto (con descuento)</th>
                  <th>Total Facturas</th>
                </tr>
              </thead>
              <tbody>
                {formasPagoFiltradas.map((fp) => (
                  <tr key={fp.forma_pago}>
                    <td>
                      <span className="badge badge-info">{fp.forma_pago}</span>
                    </td>
                    <td>{fp.total_operaciones}</td>
                    <td>{formatoMoneda(fp.monto_bruto)}</td>
                    <td className="cell-strong">
                      {formatoMoneda(fp.monto_neto)}
                    </td>
                    <td>{fp.total_facturas}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Resumen de cirugías */}
      <section className="card">
        <div className="card-header">
          <div>
            <h3>Resumen de Cirugías por Tipo</h3>
            <p className="text-muted">
              Intervenciones quirúrgicas agrupadas por procedimiento, uso de
              anestesia e ingreso bruto.
            </p>
          </div>
        </div>

        <div className="filters-bar">
          <div className="filter-group filter-grow">
            <label htmlFor="fa-cir">Filtrar por tipo de cirugía</label>
            <input
              id="fa-cir"
              type="text"
              placeholder="Ej. Amigdalectomía, Hernioplastía..."
              value={filtroTipoCirugia}
              onChange={(e) => setFiltroTipoCirugia(e.target.value)}
            />
          </div>
        </div>

        {cirugiasFiltradas.length === 0 ? (
          <EmptyState
            titulo="Sin cirugías que coincidan"
            mensaje="No se encontraron estadísticas de cirugías con ese filtro."
          />
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Tipo de Cirugía</th>
                  <th>Total Cirugías</th>
                  <th>Con Anestesia</th>
                  <th>Ingreso Bruto</th>
                </tr>
              </thead>
              <tbody>
                {cirugiasFiltradas.map((c) => (
                  <tr key={c.tipo}>
                    <td className="cell-strong">{c.tipo}</td>
                    <td>{c.total_cirugias}</td>
                    <td>{c.con_anestesia}</td>
                    <td>{formatoMoneda(c.ingreso_bruto)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Resumen por tutor */}
      <section className="card">
        <div className="card-header">
          <div>
            <h3>Resumen de Expedientes por Tutor</h3>
            <p className="text-muted">
              Distribución de pacientes, consultas y cirugías por cada
              expediente familiar.
            </p>
          </div>
        </div>

        <div className="filters-bar">
          <div className="filter-group filter-grow">
            <label htmlFor="fa-tut">Filtrar por nombre del tutor</label>
            <input
              id="fa-tut"
              type="text"
              placeholder="Ej. María, Carlos, Ana..."
              value={filtroTutorResumen}
              onChange={(e) => setFiltroTutorResumen(e.target.value)}
            />
          </div>
        </div>

        {tutoresFiltrados.length === 0 ? (
          <EmptyState
            titulo="Sin tutores que coincidan"
            mensaje="No hay resúmenes de tutores con ese filtro."
          />
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Expediente</th>
                  <th>Nombre del Tutor</th>
                  <th>Pacientes</th>
                  <th>Consultas</th>
                  <th>Cirugías</th>
                </tr>
              </thead>
              <tbody>
                {tutoresFiltrados.map((t) => (
                  <tr key={t.id_tutor}>
                    <td>
                      <span className="id-chip">#{t.id_tutor}</span>
                    </td>
                    <td className="cell-strong">{t.tutor}</td>
                    <td>{t.total_pacientes}</td>
                    <td>{t.total_consultas}</td>
                    <td>{t.total_cirugias}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
        </>
      )}
    </div>
  );
}
