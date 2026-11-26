import React, { useEffect, useState } from "react";
import {
  actualizarConsulta,
  agregarConsulta,
  eliminarConsulta,
  listarConsultas,
  listarPacientes,
} from "../services/api";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  TimeSeriesChart,
} from "../components/StatusViews";
import { IconCheck, IconPlus } from "../components/Icons";

export default function ConsultasView({ pacienteInicialId }) {
  const [pacientesOpciones, setPacientesOpciones] = useState([]);
  const [idPacienteActivo, setIdPacienteActivo] = useState(
    pacienteInicialId ? String(pacienteInicialId) : ""
  );

  const [consultas, setConsultas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  const [filtroTexto, setFiltroTexto] = useState("");
  const [filtroFormaPago, setFiltroFormaPago] = useState("");

  const [indiceSeleccionado, setIndiceSeleccionado] = useState(null);
  const [formEditar, setFormEditar] = useState({
    fecha: "",
    padecimientos: "",
    diagnostico: "",
    medicamentos_recetados: "",
    notas: "",
    cantidad: "",
    forma_pago: "efectivo",
    factura: false,
    descuento: "",
  });

  const [mostrarFormCrear, setMostrarFormCrear] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState(null);
  const [errorAccion, setErrorAccion] = useState(null);
  const [formNueva, setFormNueva] = useState({
    fecha: "2026-05-12",
    padecimientos: "fiebre, tos",
    diagnostico: "",
    medicamentos_recetados: "",
    notas: "",
    cantidad: "800",
    forma_pago: "efectivo",
    factura: false,
    descuento: "",
  });

  const cargarConsultasPaciente = async (idPac = idPacienteActivo) => {
    if (!idPac) {
      setConsultas([]);
      setCargando(false);
      return;
    }
    setCargando(true);
    setError(null);
    setIndiceSeleccionado(null);
    try {
      const data = await listarConsultas(Number(idPac));
      setConsultas(data || []);
    } catch (err) {
      setConsultas([]);
      setError(
        err.message || "Error al consultar el historial clínico del paciente."
      );
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    let activo = true;
    const inicializar = async () => {
      setCargando(true);
      setError(null);
      try {
        const res = await listarPacientes({ skip: 0, limit: 100 });
        if (!activo) return;
        const items = res.items || [];
        setPacientesOpciones(items);

        const objetivo = pacienteInicialId
          ? String(pacienteInicialId)
          : items.length > 0
          ? String(items[0].paciente.id_paciente)
          : "";

        setIdPacienteActivo(objetivo);
        if (objetivo) {
          await cargarConsultasPaciente(objetivo);
        } else {
          setConsultas([]);
          setCargando(false);
        }
      } catch (err) {
        if (!activo) return;
        setPacientesOpciones([]);
        setConsultas([]);
        setError(
          err.message || "No se pudo cargar la lista de pacientes."
        );
        setCargando(false);
      }
    };
    inicializar();
    return () => {
      activo = false;
    };
  }, [pacienteInicialId]);

  const seleccionarParaDetalle = (con, indiceReal) => {
    setIndiceSeleccionado(indiceReal);
    setMensaje(null);
    setErrorAccion(null);
    setFormEditar({
      fecha: con.fecha || "",
      padecimientos: (con.padecimientos || []).join(", "),
      diagnostico: con.diagnostico || "",
      medicamentos_recetados: (con.medicamentos_recetados || []).join(", "),
      notas: con.notas || "",
      cantidad: String(con.pago?.cantidad ?? ""),
      forma_pago: con.pago?.forma_pago || "efectivo",
      factura: Boolean(con.pago?.factura),
      descuento:
        con.pago?.descuento !== null && con.pago?.descuento !== undefined
          ? String(con.pago.descuento)
          : "",
    });
  };

  const handleCrearConsulta = async (e) => {
    e.preventDefault();
    setGuardando(true);
    setMensaje(null);
    setErrorAccion(null);
    try {
      const payload = {
        fecha: formNueva.fecha,
        padecimientos: formNueva.padecimientos
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        diagnostico: formNueva.diagnostico.trim(),
        medicamentos_recetados: formNueva.medicamentos_recetados
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        ...(formNueva.notas.trim() ? { notas: formNueva.notas.trim() } : {}),
        pago: {
          cantidad: Number(formNueva.cantidad),
          forma_pago: formNueva.forma_pago,
          factura: Boolean(formNueva.factura),
          descuento:
            formNueva.descuento !== "" ? Number(formNueva.descuento) : null,
        },
      };
      await agregarConsulta(Number(idPacienteActivo), payload);
      setMostrarFormCrear(false);
      setMensaje(
        `Nueva consulta registrada para el paciente #${idPacienteActivo}.`
      );
      setFormNueva((prev) => ({
        ...prev,
        diagnostico: "",
        medicamentos_recetados: "",
        notas: "",
      }));
      await cargarConsultasPaciente(idPacienteActivo);
    } catch (err) {
      setErrorAccion(err.message);
    } finally {
      setGuardando(false);
    }
  };

  const handleActualizarConsulta = async (e) => {
    e.preventDefault();
    if (indiceSeleccionado === null) return;
    setGuardando(true);
    setMensaje(null);
    setErrorAccion(null);
    try {
      const payload = {
        fecha: formEditar.fecha,
        padecimientos: formEditar.padecimientos
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        diagnostico: formEditar.diagnostico.trim(),
        medicamentos_recetados: formEditar.medicamentos_recetados
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        ...(formEditar.notas.trim() ? { notas: formEditar.notas.trim() } : {}),
        pago: {
          cantidad: Number(formEditar.cantidad),
          forma_pago: formEditar.forma_pago,
          factura: Boolean(formEditar.factura),
          descuento:
            formEditar.descuento !== "" ? Number(formEditar.descuento) : null,
        },
      };
      await actualizarConsulta(
        Number(idPacienteActivo),
        indiceSeleccionado,
        payload
      );
      setMensaje(`Consulta #${indiceSeleccionado + 1} actualizada correctamente.`);
      await cargarConsultasPaciente(idPacienteActivo);
    } catch (err) {
      setErrorAccion(err.message);
    } finally {
      setGuardando(false);
    }
  };

  const handleEliminarConsulta = async (indice) => {
    setGuardando(true);
    setMensaje(null);
    setErrorAccion(null);
    try {
      await eliminarConsulta(Number(idPacienteActivo), indice);
      if (indiceSeleccionado === indice) {
        setIndiceSeleccionado(null);
      }
      setMensaje(`Consulta #${indice + 1} eliminada correctamente.`);
      await cargarConsultasPaciente(idPacienteActivo);
    } catch (err) {
      setErrorAccion(err.message);
    } finally {
      setGuardando(false);
    }
  };

  const consultasConIndice = consultas.map((c, idx) => ({ ...c, _indice: idx }));
  const consultasFiltradas = consultasConIndice.filter((c) => {
    if (filtroFormaPago && c.pago?.forma_pago !== filtroFormaPago) return false;
    if (filtroTexto) {
      const q = filtroTexto.toLowerCase();
      const enDiag = (c.diagnostico || "").toLowerCase().includes(q);
      const enPad = (c.padecimientos || []).some((p) =>
        p.toLowerCase().includes(q)
      );
      const enMed = (c.medicamentos_recetados || []).some((m) =>
        m.toLowerCase().includes(q)
      );
      if (!enDiag && !enPad && !enMed) return false;
    }
    return true;
  });

  const serieTiempoConsultas = consultas.map((c) => ({
    fecha: c.fecha,
    valor: Number(c.pago?.cantidad || 0),
  }));

  return (
    <div className="view-container">
      <div className="section-header">
        <div>
          <h2>Historial de Consultas Médicas</h2>
          <p className="text-muted">
            Registro de padecimientos, diagnósticos clínicos, recetas y control
            de pagos por paciente.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setMostrarFormCrear((v) => !v)}
        >
          {!mostrarFormCrear && <IconPlus size={16} />}
          {mostrarFormCrear ? "Cerrar formulario" : "Nueva Consulta"}
        </button>
      </div>

      {/* Selector de Paciente */}
      <section className="card">
        <div className="filters-bar" style={{ marginBottom: 0 }}>
          <div className="filter-group filter-grow">
            <label htmlFor="sel-pac-consultas">Seleccionar Paciente</label>
            <select
              id="sel-pac-consultas"
              value={idPacienteActivo}
              onChange={(e) => {
                setIdPacienteActivo(e.target.value);
                cargarConsultasPaciente(e.target.value);
              }}
            >
              {pacientesOpciones.length === 0 ? (
                <option value="">Sin pacientes disponibles</option>
              ) : (
                pacientesOpciones.map((item) => (
                  <option
                    key={item.paciente.id_paciente}
                    value={item.paciente.id_paciente}
                  >
                    #{item.paciente.id_paciente} — {item.paciente.nombre} (Tutor:{" "}
                    {item.tutor})
                  </option>
                ))
              )}
            </select>
          </div>
          <div className="filter-group">
            <label htmlFor="input-pac-consultas">No. de Paciente</label>
            <input
              id="input-pac-consultas"
              type="number"
              min="1"
              value={idPacienteActivo}
              onChange={(e) => setIdPacienteActivo(e.target.value)}
            />
          </div>
          <div className="filter-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => cargarConsultasPaciente(idPacienteActivo)}
            >
              Cargar Historial
            </button>
          </div>
        </div>
      </section>

      {mensaje && (
        <div className="alert alert-success" role="status">
          <div className="alert-content">
            <IconCheck size={18} />
            <span>{mensaje}</span>
          </div>
          <button
            type="button"
            className="btn-close"
            aria-label="Cerrar notificación"
            onClick={() => setMensaje(null)}
          >
            ×
          </button>
        </div>
      )}
      {errorAccion && (
        <ErrorState
          mensaje={errorAccion}
          onRetry={() => setErrorAccion(null)}
        />
      )}

      {/* Formulario de nueva consulta */}
      {mostrarFormCrear && (
        <section className="card form-card">
          <div className="card-header">
            <div>
              <h3>
                Registrar Nueva Consulta — Paciente #{idPacienteActivo}
              </h3>
              <p className="text-muted">
                Captura los datos clínicos de la visita, medicamentos recetados
                y detalles del cobro.
              </p>
            </div>
          </div>

          <form onSubmit={handleCrearConsulta} className="form-grid">
            <div className="form-field">
              <label htmlFor="nc-fecha">Fecha de Consulta *</label>
              <input
                id="nc-fecha"
                type="date"
                required
                value={formNueva.fecha}
                onChange={(e) =>
                  setFormNueva({ ...formNueva, fecha: e.target.value })
                }
              />
            </div>
            <div className="form-field form-span-2">
              <label htmlFor="nc-pad">
                Padecimientos / Motivos de Visita (separados por coma) *
              </label>
              <input
                id="nc-pad"
                type="text"
                required
                placeholder="Ej. fiebre, dolor de oído"
                value={formNueva.padecimientos}
                onChange={(e) =>
                  setFormNueva({ ...formNueva, padecimientos: e.target.value })
                }
              />
            </div>
            <div className="form-field">
              <label htmlFor="nc-diag">Diagnóstico Clínico *</label>
              <input
                id="nc-diag"
                type="text"
                required
                placeholder="Ej. Otitis media aguda"
                value={formNueva.diagnostico}
                onChange={(e) =>
                  setFormNueva({ ...formNueva, diagnostico: e.target.value })
                }
              />
            </div>
            <div className="form-field">
              <label htmlFor="nc-meds">
                Medicamentos Recetados (separados por coma) *
              </label>
              <input
                id="nc-meds"
                type="text"
                required
                placeholder="Ej. Amoxicilina, Ibuprofeno"
                value={formNueva.medicamentos_recetados}
                onChange={(e) =>
                  setFormNueva({
                    ...formNueva,
                    medicamentos_recetados: e.target.value,
                  })
                }
              />
            </div>
            <div className="form-field">
              <label htmlFor="nc-notas">Notas Adicionales (opcional)</label>
              <input
                id="nc-notas"
                type="text"
                value={formNueva.notas}
                onChange={(e) =>
                  setFormNueva({ ...formNueva, notas: e.target.value })
                }
              />
            </div>
            <div className="form-field">
              <label htmlFor="nc-cant">Monto del Pago *</label>
              <input
                id="nc-cant"
                type="number"
                min="1"
                step="0.01"
                required
                value={formNueva.cantidad}
                onChange={(e) =>
                  setFormNueva({ ...formNueva, cantidad: e.target.value })
                }
              />
            </div>
            <div className="form-field">
              <label htmlFor="nc-fpago">Forma de Pago *</label>
              <select
                id="nc-fpago"
                value={formNueva.forma_pago}
                onChange={(e) =>
                  setFormNueva({ ...formNueva, forma_pago: e.target.value })
                }
              >
                <option value="efectivo">Efectivo</option>
                <option value="tarjeta">Tarjeta</option>
                <option value="transferencia">Transferencia</option>
              </select>
            </div>
            <div className="form-field">
              <label htmlFor="nc-desc">Descuento % (0 - 100)</label>
              <input
                id="nc-desc"
                type="number"
                min="0"
                max="100"
                placeholder="Opcional"
                value={formNueva.descuento}
                onChange={(e) =>
                  setFormNueva({ ...formNueva, descuento: e.target.value })
                }
              />
            </div>
            <div className="form-field form-checkbox-align">
              <label className="checkbox-inline">
                <input
                  type="checkbox"
                  checked={formNueva.factura}
                  onChange={(e) =>
                    setFormNueva({ ...formNueva, factura: e.target.checked })
                  }
                />
                <span>Requiere factura</span>
              </label>
            </div>
            <div className="form-actions form-span-3">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={guardando}
              >
                {guardando ? "Guardando..." : "Guardar Consulta"}
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setMostrarFormCrear(false)}
              >
                Cancelar
              </button>
            </div>
          </form>
        </section>
      )}

      {cargando ? (
        <LoadingState
          mensaje={`Cargando consultas del paciente #${idPacienteActivo}...`}
        />
      ) : error ? (
        <ErrorState
          mensaje={error}
          onRetry={() => cargarConsultasPaciente(idPacienteActivo)}
        />
      ) : (
        <>
          <TimeSeriesChart
            titulo={`Historial de Pagos por Consulta — Paciente #${idPacienteActivo}`}
            subtitulo="Monto registrado por fecha de consulta médica"
            puntos={serieTiempoConsultas}
            prefijoValor="$"
            color="#0d9488"
          />

          <section className="card">
            <div className="card-header">
              <div>
                <h3>Consultas del Paciente #{idPacienteActivo}</h3>
                <p className="text-muted">
                  Total registradas: <strong>{consultasFiltradas.length}</strong>
                </p>
              </div>
            </div>

            <div className="filters-bar">
              <div className="filter-group filter-grow">
                <label htmlFor="fc-texto">
                  Filtrar por padecimiento, diagnóstico o medicamento
                </label>
                <input
                  id="fc-texto"
                  type="text"
                  placeholder="Ej. fiebre, faringoamigdalitis, amoxicilina..."
                  value={filtroTexto}
                  onChange={(e) => setFiltroTexto(e.target.value)}
                />
              </div>
              <div className="filter-group">
                <label htmlFor="fc-fpago">Forma de Pago</label>
                <select
                  id="fc-fpago"
                  value={filtroFormaPago}
                  onChange={(e) => setFiltroFormaPago(e.target.value)}
                >
                  <option value="">Todas</option>
                  <option value="efectivo">Efectivo</option>
                  <option value="tarjeta">Tarjeta</option>
                  <option value="transferencia">Transferencia</option>
                </select>
              </div>
            </div>

            {consultasFiltradas.length === 0 ? (
              <EmptyState
                titulo="Sin consultas registradas"
                mensaje="Este paciente no tiene consultas que coincidan con el filtro actual."
              />
            ) : (
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>No.</th>
                      <th>Fecha</th>
                      <th>Padecimientos</th>
                      <th>Diagnóstico</th>
                      <th>Medicamentos Recetados</th>
                      <th>Pago</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {consultasFiltradas.map((con) => (
                      <tr key={con._indice}>
                        <td>
                          <span className="id-chip">#{con._indice + 1}</span>
                        </td>
                        <td className="cell-nowrap">{con.fecha}</td>
                        <td>{(con.padecimientos || []).join(", ")}</td>
                        <td className="cell-strong">{con.diagnostico}</td>
                        <td>{(con.medicamentos_recetados || []).join(", ")}</td>
                        <td className="cell-nowrap">
                          <strong>
                            ${Number(con.pago?.cantidad || 0).toLocaleString("es-MX")}
                          </strong>{" "}
                          <span className="text-muted-inline">
                            ({con.pago?.forma_pago}
                            {con.pago?.descuento
                              ? ` · -${con.pago.descuento}%`
                              : ""}
                            {con.pago?.factura ? " · Factura" : ""})
                          </span>
                        </td>
                        <td>
                          <div className="row-actions">
                            <button
                              type="button"
                              className="btn btn-sm btn-soft-primary"
                              onClick={() =>
                                seleccionarParaDetalle(con, con._indice)
                              }
                            >
                              Detalle / Editar
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-danger"
                              onClick={() => handleEliminarConsulta(con._indice)}
                            >
                              Eliminar
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      {/* Detalle y edición de consulta */}
      {indiceSeleccionado !== null && (
        <section className="card detail-card">
          <div className="card-header">
            <div>
              <h3>
                Detalle y Edición de Consulta #{indiceSeleccionado + 1}
              </h3>
              <p className="text-muted">
                Paciente #{idPacienteActivo} · Modifica el diagnóstico, receta o
                información de cobro.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setIndiceSeleccionado(null)}
            >
              Cerrar detalle
            </button>
          </div>

          <form onSubmit={handleActualizarConsulta} className="form-grid">
            <div className="form-field">
              <label htmlFor="ec-fecha">Fecha de Consulta *</label>
              <input
                id="ec-fecha"
                type="date"
                required
                value={formEditar.fecha}
                onChange={(e) =>
                  setFormEditar({ ...formEditar, fecha: e.target.value })
                }
              />
            </div>
            <div className="form-field form-span-2">
              <label htmlFor="ec-pad">
                Padecimientos (separados por coma) *
              </label>
              <input
                id="ec-pad"
                type="text"
                required
                value={formEditar.padecimientos}
                onChange={(e) =>
                  setFormEditar({
                    ...formEditar,
                    padecimientos: e.target.value,
                  })
                }
              />
            </div>
            <div className="form-field">
              <label htmlFor="ec-diag">Diagnóstico *</label>
              <input
                id="ec-diag"
                type="text"
                required
                value={formEditar.diagnostico}
                onChange={(e) =>
                  setFormEditar({ ...formEditar, diagnostico: e.target.value })
                }
              />
            </div>
            <div className="form-field">
              <label htmlFor="ec-meds">
                Medicamentos Recetados (separados por coma) *
              </label>
              <input
                id="ec-meds"
                type="text"
                required
                value={formEditar.medicamentos_recetados}
                onChange={(e) =>
                  setFormEditar({
                    ...formEditar,
                    medicamentos_recetados: e.target.value,
                  })
                }
              />
            </div>
            <div className="form-field">
              <label htmlFor="ec-notas">Notas Médicas</label>
              <input
                id="ec-notas"
                type="text"
                value={formEditar.notas}
                onChange={(e) =>
                  setFormEditar({ ...formEditar, notas: e.target.value })
                }
              />
            </div>
            <div className="form-field">
              <label htmlFor="ec-cant">Monto del Pago *</label>
              <input
                id="ec-cant"
                type="number"
                min="1"
                step="0.01"
                required
                value={formEditar.cantidad}
                onChange={(e) =>
                  setFormEditar({ ...formEditar, cantidad: e.target.value })
                }
              />
            </div>
            <div className="form-field">
              <label htmlFor="ec-fpago">Forma de Pago *</label>
              <select
                id="ec-fpago"
                value={formEditar.forma_pago}
                onChange={(e) =>
                  setFormEditar({ ...formEditar, forma_pago: e.target.value })
                }
              >
                <option value="efectivo">Efectivo</option>
                <option value="tarjeta">Tarjeta</option>
                <option value="transferencia">Transferencia</option>
              </select>
            </div>
            <div className="form-field">
              <label htmlFor="ec-desc">Descuento %</label>
              <input
                id="ec-desc"
                type="number"
                min="0"
                max="100"
                value={formEditar.descuento}
                onChange={(e) =>
                  setFormEditar({ ...formEditar, descuento: e.target.value })
                }
              />
            </div>
            <div className="form-actions form-span-3">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={guardando}
              >
                Guardar Cambios
              </button>
              <button
                type="button"
                className="btn btn-danger"
                disabled={guardando}
                onClick={() => handleEliminarConsulta(indiceSeleccionado)}
              >
                Eliminar Consulta
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
