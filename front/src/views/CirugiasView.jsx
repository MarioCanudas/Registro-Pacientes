import React, { useEffect, useState } from "react";
import {
  actualizarCirugia,
  agregarCirugia,
  eliminarCirugia,
  listarCirugias,
  listarPacientes,
} from "../services/api";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  TimeSeriesChart,
} from "../components/StatusViews";
import { IconCheck, IconPlus } from "../components/Icons";

export default function CirugiasView({ pacienteInicialId }) {
  const [pacientesOpciones, setPacientesOpciones] = useState([]);
  const [idPacienteActivo, setIdPacienteActivo] = useState(
    pacienteInicialId ? String(pacienteInicialId) : ""
  );

  const [cirugias, setCirugias] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  const [filtroTipo, setFiltroTipo] = useState("");
  const [filtroAnestesia, setFiltroAnestesia] = useState("");

  const [cirugiaSeleccionada, setCirugiaSeleccionada] = useState(null);
  const [formEditar, setFormEditar] = useState({
    fecha: "",
    tipo: "",
    anestesia: true,
    anestesiologo: "",
    notas: "",
    cantidad: "",
    forma_pago: "transferencia",
    factura: true,
    descuento: "",
  });

  const [mostrarFormCrear, setMostrarFormCrear] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState(null);
  const [errorAccion, setErrorAccion] = useState(null);
  const [formNueva, setFormNueva] = useState({
    id_cirugia: "",
    fecha: "2026-06-15",
    tipo: "",
    anestesia: true,
    anestesiologo: "",
    notas: "",
    cantidad: "15000",
    forma_pago: "transferencia",
    factura: true,
    descuento: "",
  });

  const cargarCirugiasPaciente = async (idPac = idPacienteActivo) => {
    if (!idPac) {
      setCirugias([]);
      setCargando(false);
      return;
    }
    setCargando(true);
    setError(null);
    setCirugiaSeleccionada(null);
    try {
      const data = await listarCirugias(Number(idPac));
      setCirugias(data || []);
    } catch (err) {
      setCirugias([]);
      setError(
        err.message || "Error al consultar el historial quirúrgico del paciente."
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
          await cargarCirugiasPaciente(objetivo);
        } else {
          setCirugias([]);
          setCargando(false);
        }
      } catch (err) {
        if (!activo) return;
        setPacientesOpciones([]);
        setCirugias([]);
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

  const seleccionarCirugia = (cir) => {
    setCirugiaSeleccionada(cir);
    setMensaje(null);
    setErrorAccion(null);
    setFormEditar({
      fecha: cir.fecha || "",
      tipo: cir.tipo || "",
      anestesia: Boolean(cir.anestesia),
      anestesiologo: cir.anestesiologo || "",
      notas: cir.notas || "",
      cantidad: String(cir.pago?.cantidad ?? ""),
      forma_pago: cir.pago?.forma_pago || "transferencia",
      factura: Boolean(cir.pago?.factura),
      descuento:
        cir.pago?.descuento !== null && cir.pago?.descuento !== undefined
          ? String(cir.pago.descuento)
          : "",
    });
  };

  const handleCrearCirugia = async (e) => {
    e.preventDefault();
    setGuardando(true);
    setMensaje(null);
    setErrorAccion(null);
    try {
      const payload = {
        id_cirugia: Number(formNueva.id_cirugia),
        fecha: formNueva.fecha,
        tipo: formNueva.tipo.trim(),
        anestesia: Boolean(formNueva.anestesia),
        anestesiologo: formNueva.anestesiologo.trim() || null,
        ...(formNueva.notas.trim() ? { notas: formNueva.notas.trim() } : {}),
        pago: {
          cantidad: Number(formNueva.cantidad),
          forma_pago: formNueva.forma_pago,
          factura: Boolean(formNueva.factura),
          descuento:
            formNueva.descuento !== "" ? Number(formNueva.descuento) : null,
        },
      };
      await agregarCirugia(Number(idPacienteActivo), payload);
      setMostrarFormCrear(false);
      setMensaje(
        `Cirugía #${payload.id_cirugia} registrada para el paciente #${idPacienteActivo}.`
      );
      setFormNueva((prev) => ({
        ...prev,
        id_cirugia: "",
        tipo: "",
        anestesiologo: "",
        notas: "",
      }));
      await cargarCirugiasPaciente(idPacienteActivo);
    } catch (err) {
      setErrorAccion(err.message);
    } finally {
      setGuardando(false);
    }
  };

  const handleActualizarCirugia = async (e) => {
    e.preventDefault();
    if (!cirugiaSeleccionada) return;
    setGuardando(true);
    setMensaje(null);
    setErrorAccion(null);
    try {
      const payload = {
        fecha: formEditar.fecha,
        tipo: formEditar.tipo.trim(),
        anestesia: Boolean(formEditar.anestesia),
        anestesiologo: formEditar.anestesiologo.trim() || null,
        ...(formEditar.notas.trim() ? { notas: formEditar.notas.trim() } : {}),
        pago: {
          cantidad: Number(formEditar.cantidad),
          forma_pago: formEditar.forma_pago,
          factura: Boolean(formEditar.factura),
          descuento:
            formEditar.descuento !== "" ? Number(formEditar.descuento) : null,
        },
      };
      await actualizarCirugia(
        Number(idPacienteActivo),
        cirugiaSeleccionada.id_cirugia,
        payload
      );
      setMensaje(
        `Cirugía #${cirugiaSeleccionada.id_cirugia} actualizada correctamente.`
      );
      await cargarCirugiasPaciente(idPacienteActivo);
    } catch (err) {
      setErrorAccion(err.message);
    } finally {
      setGuardando(false);
    }
  };

  const handleEliminarCirugia = async (idCirugia) => {
    setGuardando(true);
    setMensaje(null);
    setErrorAccion(null);
    try {
      await eliminarCirugia(Number(idPacienteActivo), idCirugia);
      if (cirugiaSeleccionada?.id_cirugia === idCirugia) {
        setCirugiaSeleccionada(null);
      }
      setMensaje(`Cirugía #${idCirugia} eliminada correctamente.`);
      await cargarCirugiasPaciente(idPacienteActivo);
    } catch (err) {
      setErrorAccion(err.message);
    } finally {
      setGuardando(false);
    }
  };

  const cirugiasFiltradas = cirugias.filter((c) => {
    if (
      filtroTipo &&
      !(c.tipo || "").toLowerCase().includes(filtroTipo.toLowerCase())
    ) {
      return false;
    }
    if (filtroAnestesia === "si" && !c.anestesia) return false;
    if (filtroAnestesia === "no" && c.anestesia) return false;
    return true;
  });

  const serieTiempoCirugias = cirugias.map((c) => ({
    fecha: c.fecha,
    valor: Number(c.pago?.cantidad || 0),
  }));

  return (
    <div className="view-container">
      <div className="section-header">
        <div>
          <h2>Registro de Cirugías</h2>
          <p className="text-muted">
            Control de intervenciones quirúrgicas, anestesia, especialista
            responsable y pagos por paciente.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setMostrarFormCrear((v) => !v)}
        >
          {!mostrarFormCrear && <IconPlus size={16} />}
          {mostrarFormCrear ? "Cerrar formulario" : "Registrar Cirugía"}
        </button>
      </div>

      {/* Selector de Paciente */}
      <section className="card">
        <div className="filters-bar" style={{ marginBottom: 0 }}>
          <div className="filter-group filter-grow">
            <label htmlFor="sel-pac-cirugias">Seleccionar Paciente</label>
            <select
              id="sel-pac-cirugias"
              value={idPacienteActivo}
              onChange={(e) => {
                setIdPacienteActivo(e.target.value);
                cargarCirugiasPaciente(e.target.value);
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
            <label htmlFor="inp-pac-cirugias">No. de Paciente</label>
            <input
              id="inp-pac-cirugias"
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
              onClick={() => cargarCirugiasPaciente(idPacienteActivo)}
            >
              Cargar Cirugías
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

      {/* Formulario de nueva cirugía */}
      {mostrarFormCrear && (
        <section className="card form-card">
          <div className="card-header">
            <div>
              <h3>Registrar Nueva Cirugía — Paciente #{idPacienteActivo}</h3>
              <p className="text-muted">
                Documenta el procedimiento quirúrgico, uso de anestesia y datos
                de facturación.
              </p>
            </div>
          </div>

          <form onSubmit={handleCrearCirugia} className="form-grid">
            <div className="form-field">
              <label htmlFor="nq-id">Número de Cirugía *</label>
              <input
                id="nq-id"
                type="number"
                min="1"
                required
                placeholder="Ej. 10"
                value={formNueva.id_cirugia}
                onChange={(e) =>
                  setFormNueva({ ...formNueva, id_cirugia: e.target.value })
                }
              />
            </div>
            <div className="form-field">
              <label htmlFor="nq-fecha">Fecha de Intervención *</label>
              <input
                id="nq-fecha"
                type="date"
                required
                value={formNueva.fecha}
                onChange={(e) =>
                  setFormNueva({ ...formNueva, fecha: e.target.value })
                }
              />
            </div>
            <div className="form-field">
              <label htmlFor="nq-tipo">Tipo de Cirugía *</label>
              <input
                id="nq-tipo"
                type="text"
                required
                placeholder="Ej. Apendicectomía laparoscópica"
                value={formNueva.tipo}
                onChange={(e) =>
                  setFormNueva({ ...formNueva, tipo: e.target.value })
                }
              />
            </div>
            <div className="form-field">
              <label htmlFor="nq-anes-doc">Anestesiólogo (opcional)</label>
              <input
                id="nq-anes-doc"
                type="text"
                placeholder="Ej. Dra. Elena Ruiz"
                value={formNueva.anestesiologo}
                onChange={(e) =>
                  setFormNueva({ ...formNueva, anestesiologo: e.target.value })
                }
              />
            </div>
            <div className="form-field">
              <label htmlFor="nq-notas">Notas Quirúrgicas (opcional)</label>
              <input
                id="nq-notas"
                type="text"
                value={formNueva.notas}
                onChange={(e) =>
                  setFormNueva({ ...formNueva, notas: e.target.value })
                }
              />
            </div>
            <div className="form-field form-checkbox-align">
              <label className="checkbox-inline">
                <input
                  type="checkbox"
                  checked={formNueva.anestesia}
                  onChange={(e) =>
                    setFormNueva({ ...formNueva, anestesia: e.target.checked })
                  }
                />
                <span>Requirió anestesia</span>
              </label>
            </div>
            <div className="form-field">
              <label htmlFor="nq-cant">Monto del Pago *</label>
              <input
                id="nq-cant"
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
              <label htmlFor="nq-fpago">Forma de Pago *</label>
              <select
                id="nq-fpago"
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
              <label htmlFor="nq-desc">Descuento % (0 - 100)</label>
              <input
                id="nq-desc"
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
            <div className="form-actions form-span-3">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={guardando}
              >
                {guardando ? "Guardando..." : "Guardar Cirugía"}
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
          mensaje={`Consultando cirugías del paciente #${idPacienteActivo}...`}
        />
      ) : error ? (
        <ErrorState
          mensaje={error}
          onRetry={() => cargarCirugiasPaciente(idPacienteActivo)}
        />
      ) : (
        <>
          <TimeSeriesChart
            titulo={`Historial Quirúrgico — Paciente #${idPacienteActivo}`}
            subtitulo="Monto de intervenciones quirúrgicas practicadas por fecha"
            puntos={serieTiempoCirugias}
            prefijoValor="$"
            color="#4f46e5"
          />

          <section className="card">
            <div className="card-header">
              <div>
                <h3>Cirugías del Paciente #{idPacienteActivo}</h3>
                <p className="text-muted">
                  Total registradas: <strong>{cirugiasFiltradas.length}</strong>
                </p>
              </div>
            </div>

            <div className="filters-bar">
              <div className="filter-group filter-grow">
                <label htmlFor="fq-tipo">Filtrar por tipo de cirugía</label>
                <input
                  id="fq-tipo"
                  type="text"
                  placeholder="Ej. Amigdalectomía, Hernioplastía..."
                  value={filtroTipo}
                  onChange={(e) => setFiltroTipo(e.target.value)}
                />
              </div>
              <div className="filter-group">
                <label htmlFor="fq-anes">Uso de Anestesia</label>
                <select
                  id="fq-anes"
                  value={filtroAnestesia}
                  onChange={(e) => setFiltroAnestesia(e.target.value)}
                >
                  <option value="">Todas</option>
                  <option value="si">Con anestesia</option>
                  <option value="no">Sin anestesia</option>
                </select>
              </div>
            </div>

            {cirugiasFiltradas.length === 0 ? (
              <EmptyState
                titulo="Sin cirugías registradas"
                mensaje="Este paciente no tiene cirugías registradas con el filtro actual."
              />
            ) : (
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Cirugía</th>
                      <th>Fecha</th>
                      <th>Procedimiento</th>
                      <th>Anestesia</th>
                      <th>Anestesiólogo</th>
                      <th>Pago</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cirugiasFiltradas.map((cir) => (
                      <tr key={cir.id_cirugia}>
                        <td>
                          <span className="id-chip">#{cir.id_cirugia}</span>
                        </td>
                        <td className="cell-nowrap">{cir.fecha}</td>
                        <td className="cell-strong">{cir.tipo}</td>
                        <td>
                          <span
                            className={`badge ${
                              cir.anestesia ? "badge-info" : "badge-neutral"
                            }`}
                          >
                            {cir.anestesia ? "Sí" : "No"}
                          </span>
                        </td>
                        <td>{cir.anestesiologo || "No aplica"}</td>
                        <td className="cell-nowrap">
                          <strong>
                            ${Number(cir.pago?.cantidad || 0).toLocaleString("es-MX")}
                          </strong>{" "}
                          <span className="text-muted-inline">
                            ({cir.pago?.forma_pago})
                          </span>
                        </td>
                        <td>
                          <div className="row-actions">
                            <button
                              type="button"
                              className="btn btn-sm btn-soft-primary"
                              onClick={() => seleccionarCirugia(cir)}
                            >
                              Detalle / Editar
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-danger"
                              onClick={() =>
                                handleEliminarCirugia(cir.id_cirugia)
                              }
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

      {/* Detalle y edición de cirugía */}
      {cirugiaSeleccionada && (
        <section className="card detail-card">
          <div className="card-header">
            <div>
              <h3>
                Detalle y Edición de Cirugía #{cirugiaSeleccionada.id_cirugia}
              </h3>
              <p className="text-muted">
                Paciente #{idPacienteActivo} · Actualiza la información del
                procedimiento o del pago.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setCirugiaSeleccionada(null)}
            >
              Cerrar detalle
            </button>
          </div>

          <form onSubmit={handleActualizarCirugia} className="form-grid">
            <div className="form-field">
              <label htmlFor="eq-fecha">Fecha de Intervención *</label>
              <input
                id="eq-fecha"
                type="date"
                required
                value={formEditar.fecha}
                onChange={(e) =>
                  setFormEditar({ ...formEditar, fecha: e.target.value })
                }
              />
            </div>
            <div className="form-field">
              <label htmlFor="eq-tipo">Tipo de Cirugía *</label>
              <input
                id="eq-tipo"
                type="text"
                required
                value={formEditar.tipo}
                onChange={(e) =>
                  setFormEditar({ ...formEditar, tipo: e.target.value })
                }
              />
            </div>
            <div className="form-field">
              <label htmlFor="eq-anes-doc">Anestesiólogo</label>
              <input
                id="eq-anes-doc"
                type="text"
                value={formEditar.anestesiologo}
                onChange={(e) =>
                  setFormEditar({
                    ...formEditar,
                    anestesiologo: e.target.value,
                  })
                }
              />
            </div>
            <div className="form-field">
              <label htmlFor="eq-notas">Notas Quirúrgicas</label>
              <input
                id="eq-notas"
                type="text"
                value={formEditar.notas}
                onChange={(e) =>
                  setFormEditar({ ...formEditar, notas: e.target.value })
                }
              />
            </div>
            <div className="form-field">
              <label htmlFor="eq-cant">Monto del Pago *</label>
              <input
                id="eq-cant"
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
              <label htmlFor="eq-fpago">Forma de Pago *</label>
              <select
                id="eq-fpago"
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
                onClick={() =>
                  handleEliminarCirugia(cirugiaSeleccionada.id_cirugia)
                }
              >
                Eliminar Cirugía
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
