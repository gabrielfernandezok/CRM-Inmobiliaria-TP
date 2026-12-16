import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getPanel } from '../api/panel.js';
import ApiErrorMessage from '../components/ApiErrorMessage.jsx';
import { formatEnum } from '../utils/format.js';
import { useAuth } from '../context/AuthContext.jsx';

function formatPanelDate(value) {
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('es-AR', { timeZone: 'UTC' }).format(date);
}

export default function HomePage() {
  const { user } = useAuth();
  const profiles = Array.isArray(user?.perfiles) ? user.perfiles : [];
  const displayName = user?.nombre || user?.nombreUsuario || 'Usuario';
  const [panel, setPanel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    getPanel()
      .then((result) => {
        if (active) setPanel(result);
      })
      .catch((requestError) => {
        if (active) setError(requestError);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const maxOpportunities = panel
    ? Math.max(...panel.oportunidadesPorEtapa.map(({ cantidad }) => cantidad), 1)
    : 1;

  return (
    <section className="page-section">
      <p className="eyebrow">Inicio</p>
      <h1>Bienvenido, {displayName}</h1>
      <p className="muted">Sesión iniciada en el CRM Inmobiliaria.</p>
      <div className="dashboard-grid">
        <article className="summary-card">
          <span className="summary-label">Usuario</span>
          <strong>{displayName}</strong>
        </article>
        <article className="summary-card">
          <span className="summary-label">Perfil{profiles.length === 1 ? '' : 'es'}</span>
          <strong>{profiles.length ? profiles.map(formatEnum).join(', ') : 'Sin perfil informado'}</strong>
        </article>
      </div>
      {loading && <p className="muted" role="status">Cargando métricas del panel…</p>}
      {error && <ApiErrorMessage error={error} />}
      {panel && !loading && !error && (
        <>
          <div className="dashboard-grid">
            <article className="summary-card">
              <span className="summary-label">Operaciones abiertas</span>
              <strong>{panel.operacionesAbiertas}</strong>
            </article>
            <article className="summary-card">
              <span className="summary-label">Visitas de la semana</span>
              <strong>{panel.visitasSemana}</strong>
            </article>
            <article className="summary-card">
              <span className="summary-label">Contratos por vencer</span>
              <strong>{panel.contratosPorVencer.cantidad}</strong>
            </article>
          </div>

          <div className="dashboard-grid panel-details-grid">
            <section className="panel-section">
              <h2>Oportunidades por etapa</h2>
              {panel.oportunidadesPorEtapa.length ? (
                <ul className="opportunity-list">
                  {panel.oportunidadesPorEtapa.map((stage) => (
                    <li className="opportunity-row" key={stage.idEtapa}>
                      <span className="opportunity-name">{stage.etapa}</span>
                      <span className="opportunity-bar-track" aria-hidden="true">
                        <span
                          className="opportunity-bar"
                          style={{ width: `${(stage.cantidad / maxOpportunities) * 100}%` }}
                        />
                      </span>
                      <strong className="opportunity-count">{stage.cantidad}</strong>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="empty-state">No hay etapas para mostrar.</p>
              )}
            </section>

            <section className="panel-section">
              <div className="panel-section-header">
                <h2>Contratos por vencer</h2>
                <Link to="/contratos">Ver contratos</Link>
              </div>
              {panel.contratosPorVencer.contratos.length ? (
                <ul className="upcoming-contract-list">
                  {panel.contratosPorVencer.contratos.map((contract) => (
                    <li className="upcoming-contract" key={contract.id}>
                      <strong>{contract.direccionPropiedad}</strong>
                      <span>Vencimiento: {formatPanelDate(contract.fechaVencimiento)}</span>
                      <span>{contract.diasRestantes} días restantes</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="empty-state">No hay contratos próximos a vencer.</p>
              )}
            </section>
          </div>
        </>
      )}
    </section>
  );
}
