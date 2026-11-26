import React, { useId } from "react";
import { IconAlert, IconInbox, IconRefresh } from "./Icons";

export function LoadingState({ mensaje = "Cargando información..." }) {
  return (
    <div className="status-box status-loading" role="status" aria-live="polite">
      <div className="spinner" aria-hidden="true" />
      <div className="status-body">
        <strong>Cargando información</strong>
        <p>{mensaje}</p>
      </div>
    </div>
  );
}

export function ErrorState({
  mensaje = "Ocurrió un error al procesar la solicitud.",
  onRetry,
}) {
  return (
    <div className="status-box status-error" role="alert">
      <div className="status-icon error-icon" aria-hidden="true">
        <IconAlert size={20} />
      </div>
      <div className="status-body">
        <strong>No se pudo completar la operación</strong>
        <p>{mensaje}</p>
        {onRetry && (
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={onRetry}
          >
            <IconRefresh size={14} />
            Reintentar
          </button>
        )}
      </div>
    </div>
  );
}

export function EmptyState({
  titulo = "Sin registros para mostrar",
  mensaje = "No se encontraron resultados con los criterios seleccionados.",
  accionTexto,
  onAccion,
}) {
  return (
    <div className="status-box status-empty">
      <div className="status-icon empty-icon" aria-hidden="true">
        <IconInbox size={22} />
      </div>
      <div className="status-body">
        <strong>{titulo}</strong>
        <p>{mensaje}</p>
        {accionTexto && onAccion && (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onAccion}
          >
            {accionTexto}
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * Gráfica SVG responsiva para series de tiempo clínicas.
 * Recibe puntos ordenados por fecha: [{ fecha: 'AAAA-MM-DD', valor: number }]
 */
export function TimeSeriesChart({
  titulo,
  subtitulo,
  puntos = [],
  prefijoValor = "",
  sufijoValor = "",
  color = "#0f766e",
}) {
  const gradientId = useId().replace(/:/g, "");

  if (!puntos || puntos.length === 0) {
    return (
      <div className="card chart-card">
        <div className="card-header">
          <div>
            <h3>{titulo}</h3>
            {subtitulo && <p className="text-muted">{subtitulo}</p>}
          </div>
        </div>
        <EmptyState
          titulo="Sin registros en este periodo"
          mensaje="Aún no hay eventos fechados disponibles para mostrar en la gráfica."
        />
      </div>
    );
  }

  const ordenados = [...puntos].sort((a, b) => a.fecha.localeCompare(b.fecha));
  const width = 760;
  const height = 244;
  const padLeft = 78;
  const padRight = 36;
  const padTop = 32;
  const padBottom = 46;
  const innerPadX = ordenados.length > 1 ? 18 : 0;

  const valores = ordenados.map((p) => Number(p.valor || 0));
  const maxVal = Math.max(...valores, 1);
  const minVal = 0;

  const plotWidth = width - padLeft - padRight;
  const usableWidth = Math.max(plotWidth - innerPadX * 2, 1);
  const plotHeight = height - padTop - padBottom;

  const coords = ordenados.map((p, idx) => {
    const x =
      ordenados.length === 1
        ? padLeft + plotWidth / 2
        : padLeft + innerPadX + (idx / (ordenados.length - 1)) * usableWidth;
    const ratio = (Number(p.valor || 0) - minVal) / (maxVal - minVal || 1);
    const y = padTop + plotHeight - ratio * plotHeight;
    return { ...p, x, y };
  });

  const polylinePoints = coords.map((c) => `${c.x},${c.y}`).join(" ");
  const areaPoints =
    coords.length > 1
      ? `${coords[0].x},${padTop + plotHeight} ${polylinePoints} ${
          coords[coords.length - 1].x
        },${padTop + plotHeight}`
      : "";

  const formatearValor = (v) => {
    const num = Number(v || 0);
    if (prefijoValor === "$" && !Number.isInteger(num)) {
      return num.toLocaleString("es-MX", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    }
    return num.toLocaleString("es-MX");
  };

  const esSerieDensa = ordenados.length > 12;
  const maxEtiquetasX = 6;
  const indicesXVisibles = new Set();
  if (ordenados.length <= maxEtiquetasX) {
    ordenados.forEach((_, i) => indicesXVisibles.add(i));
  } else {
    for (let i = 0; i < maxEtiquetasX; i++) {
      const idx = Math.round((i * (ordenados.length - 1)) / (maxEtiquetasX - 1));
      indicesXVisibles.add(idx);
    }
  }

  return (
    <div className="card chart-card">
      <div className="card-header">
        <div>
          <h3>{titulo}</h3>
          {subtitulo && <p className="text-muted">{subtitulo}</p>}
        </div>
        <span className="badge badge-info">Evolución histórica</span>
      </div>
      <div className="chart-wrapper">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="timeseries-svg"
          role="img"
          aria-label={titulo}
        >
          <defs>
            <linearGradient
              id={`grad-${gradientId}`}
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop offset="0%" stopColor={color} stopOpacity="0.22" />
              <stop offset="100%" stopColor={color} stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Líneas guía horizontales */}
          {[0, 0.5, 1].map((step) => {
            const y = padTop + plotHeight - step * plotHeight;
            const valGuia = Math.round(minVal + step * (maxVal - minVal));
            return (
              <g key={step}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#e2eceb"
                  strokeDasharray={step === 0 ? undefined : "4 4"}
                />
                <text
                  x={padLeft - 10}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill="#64748b"
                >
                  {prefijoValor}
                  {formatearValor(valGuia)}
                  {sufijoValor}
                </text>
              </g>
            );
          })}

          {/* Área bajo la curva */}
          {areaPoints && (
            <polygon points={areaPoints} fill={`url(#grad-${gradientId})`} />
          )}

          {/* Línea de serie de tiempo */}
          {coords.length > 1 && (
            <polyline
              fill="none"
              stroke={color}
              strokeWidth="2.75"
              strokeLinejoin="round"
              strokeLinecap="round"
              points={polylinePoints}
            />
          )}

          {/* Puntos y etiquetas de fecha */}
          {coords.map((c, idx) => (
            <g key={`${c.fecha}-${idx}`}>
              <circle
                cx={c.x}
                cy={c.y}
                r={esSerieDensa ? "3.2" : "5.5"}
                fill="#ffffff"
                stroke={color}
                strokeWidth={esSerieDensa ? "2" : "2.75"}
              >
                <title>
                  {c.fecha}: {prefijoValor}
                  {formatearValor(c.valor)}
                  {sufijoValor}
                </title>
              </circle>
              {!esSerieDensa && (
                <text
                  x={c.x}
                  y={c.y - 12}
                  textAnchor="middle"
                  fontSize="11.5"
                  fontWeight="600"
                  fill="#0f292a"
                >
                  {prefijoValor}
                  {formatearValor(c.valor)}
                  {sufijoValor}
                </text>
              )}
              {indicesXVisibles.has(idx) && (
                <text
                  x={c.x}
                  y={padTop + plotHeight + 24}
                  textAnchor="middle"
                  fontSize="10.5"
                  fill="#64748b"
                >
                  {c.fecha}
                </text>
              )}
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}
