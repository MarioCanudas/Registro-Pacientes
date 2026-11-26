import React, { useEffect, useState } from "react";
import {
  actualizarPaciente,
  agregarPacienteATutor,
  eliminarPaciente,
  listarPacientes,
  obtenerPaciente,
} from "../services/api";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../components/StatusViews";
import { IconCheck, IconPlus, IconSearch } from "../components/Icons";

export default function PacientesView({
  pacienteInicialId,
  onSelectPacienteModulo,
}) {
  const [lista, setLista] = useState([]);
  const [total, setTotal] = useState(0);
  const [cargandoLista, setCargandoLista] = useState(true);
  const [errorLista, setErrorLista] = useState(null);

  const [filtros, setFiltros] = useState({
    nombre: "",
    genero: "",
    edad_min: "",
    edad_max: "",
    skip: 0,
    limit: 20,
  });

  const [detalle, setDetalle] = useState(null);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [errorDetalle, setErrorDetalle] = useState(null);
  const [idBusqueda, setIdBusqueda] = useState(pacienteInicialId || "");

  const [formEditar, setFormEditar] = useState({
    nombre: "",
    fecha_nacimiento: "",
    edad: "",
    genero: "M",
  });
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState(null);
  const [errorAccion, setErrorAccion] = useState(null);

  const [mostrarFormAgregar, setMostrarFormAgregar] = useState(false);
  const [creando, setCreando] = useState(false);
  const [errorCrear, setErrorCrear] = useState(null);
  const [formNuevo, setFormNuevo] = useState({
    id_tutor: "",
    id_paciente: "",
    nombre: "",
    fecha_nacimiento: "2022-04-10",
    edad: "4",
    genero: "F",
  });

  const cargarPacientes = async (filtrosActuales = filtros) => {
    setCargandoLista(true);
    setErrorLista(null);
    try {
      const res = await listarPacientes(filtrosActuales);
      setLista(res.items || []);
      setTotal(res.total || 0);
    } catch (err) {
      setErrorLista(err.message || "Error al listar pacientes.");
    } finally {
      setCargandoLista(false);
    }
  };

  const verDetalle = async (idPaciente) => {
    if (!idPaciente) return;
    setCargandoDetalle(true);
    setErrorDetalle(null);
    setMensaje(null);
    setErrorAccion(null);
    try {
      const info = await obtenerPaciente(Number(idPaciente));
      setDetalle(info);
      setFormEditar({
        nombre: info.paciente.nombre,
        fecha_nacimiento: info.paciente.fecha_nacimiento,
        edad: String(info.paciente.edad),
        genero: info.paciente.genero,
      });
    } catch (err) {
      setDetalle(null);
      setErrorDetalle(err.message || "No se encontró el paciente.");
    } finally {
      setCargandoDetalle(false);
    }
  };

  useEffect(() => {
    cargarPacientes(filtros);
    if (pacienteInicialId) {
      verDetalle(pacienteInicialId);
    }
  }, [pacienteInicialId]);

  const handleActualizarPaciente = async (e) => {
    e.preventDefault();
    if (!detalle) return;
    setGuardando(true);
    setMensaje(null);
    setErrorAccion(null);
    try {
      const actualizado = await actualizarPaciente(
        detalle.paciente.id_paciente,
        {
          nombre: formEditar.nombre.trim(),
          fecha_nacimiento: formEditar.fecha_nacimiento,
          edad: Number(formEditar.edad),
          genero: formEditar.genero,
        }
      );
      setDetalle(actualizado);
      setMensaje(
        `Ficha del paciente #${actualizado.paciente.id_paciente} actualizada correctamente.`
      );
      await cargarPacientes();
    } catch (err) {
      setErrorAccion(err.message);
    } finally {
      setGuardando(false);
    }
  };

  const handleEliminarPaciente = async (idPaciente) => {
    setGuardando(true);
    setMensaje(null);
    setErrorAccion(null);
    try {
      await eliminarPaciente(idPaciente);
      if (detalle?.paciente?.id_paciente === idPaciente) {
        setDetalle(null);
      }
      setMensaje(`Paciente #${idPaciente} eliminado correctamente.`);
      await cargarPacientes();
    } catch (err) {
      setErrorAccion(err.message);
    } finally {
      setGuardando(false);
    }
  };

  const handleAgregarPaciente = async (e) => {
    e.preventDefault();
    setCreando(true);
    setErrorCrear(null);
    setMensaje(null);
    try {
      const payload = {
        id_paciente: Number(formNuevo.id_paciente),
        nombre: formNuevo.nombre.trim(),
        fecha_nacimiento: formNuevo.fecha_nacimiento,
        edad: Number(formNuevo.edad),
        genero: formNuevo.genero,
        consultas: [],
      };
      const creado = await agregarPacienteATutor(
        Number(formNuevo.id_tutor),
        payload
      );
      setMostrarFormAgregar(false);
      setDetalle(creado);
      setFormEditar({
        nombre: creado.paciente.nombre,
        fecha_nacimiento: creado.paciente.fecha_nacimiento,
        edad: String(creado.paciente.edad),
        genero: creado.paciente.genero,
      });
      setMensaje(
        `Paciente #${creado.paciente.id_paciente} agregado al expediente del tutor #${creado.id_tutor}.`
      );
      setFormNuevo((prev) => ({ ...prev, id_paciente: "", nombre: "" }));
      await cargarPacientes();
    } catch (err) {
      setErrorCrear(err.message);
    } finally {
      setCreando(false);
    }
  };

  const limpiarFiltros = () => {
    const limpios = {
      nombre: "",
      genero: "",
      edad_min: "",
      edad_max: "",
      skip: 0,
      limit: 20,
    };
    setFiltros(limpios);
    cargarPacientes(limpios);
  };

  return (
    <div className="view-container">
      <div className="section-header">
        <div>
          <h2>Padrón de Pacientes Pediátricos</h2>
          <p className="text-muted">
            Consulta individual, registro y actualización de fichas pediátricas
            del consultorio.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setMostrarFormAgregar((v) => !v)}
        >
          {!mostrarFormAgregar && <IconPlus size={16} />}
          {mostrarFormAgregar
            ? "Cerrar formulario"
            : "Agregar Paciente a Tutor"}
        </button>
      </div>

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

      {/* Formulario para agregar paciente a un tutor existente */}
      {mostrarFormAgregar && (
        <section className="card form-card">
          <div className="card-header">
            <div>
              <h3>Agregar Paciente a un Tutor Existente</h3>
              <p className="text-muted">
                Asocia un nuevo paciente pediátrico a un expediente familiar ya
                registrado.
              </p>
            </div>
          </div>

          {errorCrear && <ErrorState mensaje={errorCrear} />}

          <form onSubmit={handleAgregarPaciente} className="form-grid">
            <div className="form-field">
              <label htmlFor="add-pac-tutor">Número de Tutor *</label>
              <input
                id="add-pac-tutor"
                type="number"
                min="1"
                required
                value={formNuevo.id_tutor}
                onChange={(e) =>
                  setFormNuevo({ ...formNuevo, id_tutor: e.target.value })
                }
              />
            </div>
            <div className="form-field">
              <label htmlFor="add-pac-id">Número de Paciente *</label>
              <input
                id="add-pac-id"
                type="number"
                min="1"
                required
                placeholder="Ej. 5006"
                value={formNuevo.id_paciente}
                onChange={(e) =>
                  setFormNuevo({ ...formNuevo, id_paciente: e.target.value })
                }
              />
            </div>
            <div className="form-field">
              <label htmlFor="add-pac-nombre">Nombre Completo *</label>
              <input
                id="add-pac-nombre"
                type="text"
                required
                placeholder="Ej. Sofía Gómez"
                value={formNuevo.nombre}
                onChange={(e) =>
                  setFormNuevo({ ...formNuevo, nombre: e.target.value })
                }
              />
            </div>
            <div className="form-field">
              <label htmlFor="add-pac-fnac">Fecha de Nacimiento *</label>
              <input
                id="add-pac-fnac"
                type="date"
                required
                value={formNuevo.fecha_nacimiento}
                onChange={(e) =>
                  setFormNuevo({
                    ...formNuevo,
                    fecha_nacimiento: e.target.value,
                  })
                }
              />
            </div>
            <div className="form-field">
              <label htmlFor="add-pac-edad">Edad (años) *</label>
              <input
                id="add-pac-edad"
                type="number"
                min="0"
                max="120"
                required
                value={formNuevo.edad}
                onChange={(e) =>
                  setFormNuevo({ ...formNuevo, edad: e.target.value })
                }
              />
            </div>
            <div className="form-field">
              <label htmlFor="add-pac-genero">Género *</label>
              <select
                id="add-pac-genero"
                value={formNuevo.genero}
                onChange={(e) =>
                  setFormNuevo({ ...formNuevo, genero: e.target.value })
                }
              >
                <option value="F">Femenino (F)</option>
                <option value="M">Masculino (M)</option>
              </select>
            </div>
            <div className="form-actions form-span-3">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={creando}
              >
                {creando ? "Registrando..." : "Registrar Paciente"}
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setMostrarFormAgregar(false)}
              >
                Cancelar
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Tabla y filtros */}
      <section className="card">
        <div className="card-header">
          <div>
            <h3>Lista de Pacientes</h3>
            <p className="text-muted">
              Total encontrados: <strong>{total}</strong>
            </p>
          </div>
          <div className="direct-lookup">
            <input
              type="number"
              min="1"
              placeholder="Buscar por No. paciente..."
              value={idBusqueda}
              onChange={(e) => setIdBusqueda(e.target.value)}
            />
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => verDetalle(idBusqueda)}
            >
              <IconSearch size={15} />
              Consultar
            </button>
          </div>
        </div>

        <form
          className="filters-bar"
          onSubmit={(e) => {
            e.preventDefault();
            cargarPacientes(filtros);
          }}
        >
          <div className="filter-group filter-grow">
            <label htmlFor="fp-nombre">Nombre del Paciente</label>
            <input
              id="fp-nombre"
              type="text"
              placeholder="Ej. Santiago, Valeria..."
              value={filtros.nombre}
              onChange={(e) =>
                setFiltros({ ...filtros, nombre: e.target.value })
              }
            />
          </div>
          <div className="filter-group">
            <label htmlFor="fp-genero">Género</label>
            <select
              id="fp-genero"
              value={filtros.genero}
              onChange={(e) =>
                setFiltros({ ...filtros, genero: e.target.value })
              }
            >
              <option value="">Todos</option>
              <option value="M">Masculino (M)</option>
              <option value="F">Femenino (F)</option>
            </select>
          </div>
          <div className="filter-group">
            <label htmlFor="fp-emin">Edad Mín</label>
            <input
              id="fp-emin"
              type="number"
              min="0"
              max="120"
              value={filtros.edad_min}
              onChange={(e) =>
                setFiltros({ ...filtros, edad_min: e.target.value })
              }
            />
          </div>
          <div className="filter-group">
            <label htmlFor="fp-emax">Edad Máx</label>
            <input
              id="fp-emax"
              type="number"
              min="0"
              max="120"
              value={filtros.edad_max}
              onChange={(e) =>
                setFiltros({ ...filtros, edad_max: e.target.value })
              }
            />
          </div>
          <div className="filter-actions">
            <button type="submit" className="btn btn-primary">
              Filtrar
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={limpiarFiltros}
            >
              Limpiar
            </button>
          </div>
        </form>

        {cargandoLista ? (
          <LoadingState mensaje="Cargando padrón de pacientes..." />
        ) : errorLista ? (
          <ErrorState
            mensaje={errorLista}
            onRetry={() => cargarPacientes(filtros)}
          />
        ) : lista.length === 0 ? (
          <EmptyState
            titulo="Sin pacientes para mostrar"
            mensaje="No se encontraron pacientes con los criterios actuales."
            accionTexto="Limpiar filtros"
            onAccion={limpiarFiltros}
          />
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Paciente</th>
                  <th>Nombre</th>
                  <th>Nacimiento</th>
                  <th>Edad</th>
                  <th>Género</th>
                  <th>Tutor Responsable</th>
                  <th>Historial</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {lista.map((item) => {
                  const p = item.paciente;
                  return (
                    <tr key={p.id_paciente}>
                      <td>
                        <span className="id-chip">#{p.id_paciente}</span>
                      </td>
                      <td className="cell-strong">{p.nombre}</td>
                      <td>{p.fecha_nacimiento}</td>
                      <td>
                        {p.edad} {p.edad === 1 ? "año" : "años"}
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            p.genero === "F" ? "badge-rose" : "badge-sky"
                          }`}
                        >
                          {p.genero === "F" ? "Femenino" : "Masculino"}
                        </span>
                      </td>
                      <td>
                        #{item.id_tutor} — {item.tutor}
                      </td>
                      <td>
                        {(p.consultas || []).length} cons. ·{" "}
                        {(p.cirugias || []).length} cir.
                      </td>
                      <td>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn btn-sm btn-soft-primary"
                            onClick={() => verDetalle(p.id_paciente)}
                          >
                            Ficha / Editar
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline"
                            onClick={() =>
                              onSelectPacienteModulo("consultas", p.id_paciente)
                            }
                          >
                            Consultas
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            onClick={() => handleEliminarPaciente(p.id_paciente)}
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Detalle y edición de ficha */}
      {(cargandoDetalle || errorDetalle || detalle) && (
        <section className="card detail-card">
          <div className="card-header">
            <div>
              <h3>
                Ficha del Paciente{" "}
                {detalle ? `#${detalle.paciente.id_paciente}` : ""}
              </h3>
              <p className="text-muted">
                Actualiza los datos generales o navega directamente a sus
                consultas y cirugías.
              </p>
            </div>
            {detalle && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setDetalle(null)}
              >
                Cerrar ficha
              </button>
            )}
          </div>

          {cargandoDetalle ? (
            <LoadingState mensaje="Obteniendo datos del paciente..." />
          ) : errorDetalle ? (
            <ErrorState
              mensaje={errorDetalle}
              onRetry={() => verDetalle(idBusqueda)}
            />
          ) : (
            detalle && (
              <div>
                <p className="detail-meta">
                  Tutor responsable:{" "}
                  <strong>
                    #{detalle.id_tutor} — {detalle.tutor}
                  </strong>
                </p>

                <form onSubmit={handleActualizarPaciente} className="form-grid">
                  <div className="form-field">
                    <label htmlFor="ed-pac-nom">Nombre del Paciente *</label>
                    <input
                      id="ed-pac-nom"
                      type="text"
                      required
                      value={formEditar.nombre}
                      onChange={(e) =>
                        setFormEditar({ ...formEditar, nombre: e.target.value })
                      }
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="ed-pac-fnac">Fecha de Nacimiento *</label>
                    <input
                      id="ed-pac-fnac"
                      type="date"
                      required
                      value={formEditar.fecha_nacimiento}
                      onChange={(e) =>
                        setFormEditar({
                          ...formEditar,
                          fecha_nacimiento: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="ed-pac-edad">Edad (años) *</label>
                    <input
                      id="ed-pac-edad"
                      type="number"
                      min="0"
                      max="120"
                      required
                      value={formEditar.edad}
                      onChange={(e) =>
                        setFormEditar({ ...formEditar, edad: e.target.value })
                      }
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="ed-pac-gen">Género *</label>
                    <select
                      id="ed-pac-gen"
                      value={formEditar.genero}
                      onChange={(e) =>
                        setFormEditar({ ...formEditar, genero: e.target.value })
                      }
                    >
                      <option value="F">Femenino (F)</option>
                      <option value="M">Masculino (M)</option>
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
                      className="btn btn-outline"
                      onClick={() =>
                        onSelectPacienteModulo(
                          "consultas",
                          detalle.paciente.id_paciente
                        )
                      }
                    >
                      Gestionar Consultas (
                      {(detalle.paciente.consultas || []).length})
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={() =>
                        onSelectPacienteModulo(
                          "cirugias",
                          detalle.paciente.id_paciente
                        )
                      }
                    >
                      Gestionar Cirugías (
                      {(detalle.paciente.cirugias || []).length})
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger"
                      disabled={guardando}
                      onClick={() =>
                        handleEliminarPaciente(detalle.paciente.id_paciente)
                      }
                    >
                      Eliminar Paciente
                    </button>
                  </div>
                </form>
              </div>
            )
          )}
        </section>
      )}
    </div>
  );
}
