import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { getContacts } from '../api/contactos.js';
import { getAdminUsers } from '../api/administracion.js';
import { cancelTask, completeTask, createTask, getTasks } from '../api/tareas.js';
import { getMenu } from '../api/menu.js';
import ApiErrorMessage from '../components/ApiErrorMessage.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatContactOption, formatEnum } from '../utils/format.js';

const taskViews = [
  { id: 'pending', label: 'Pendientes' },
  { id: 'overdue', label: 'Vencidas' },
  { id: 'completed', label: 'Completadas' },
  { id: 'all', label: 'Todas' },
];

function findTaskProgram(menus) {
  for (const menu of menus) {
    for (const program of menu.programas || []) {
      const route = `/${(program.ruta || '').replace(/^\/+|\/+$/g, '')}`;
      if (route === '/tareas') return program;
    }
  }
  return null;
}

function dateKey(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
}

function formatTaskDate(value) {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('es-AR', { timeZone: 'UTC' }).format(date);
}

function isOverdue(task) {
  const dueDate = dateKey(task.fechaVencimiento);
  return task.estado === 'PENDIENTE' && Boolean(dueDate) && dueDate < new Date().toISOString().slice(0, 10);
}

function taskContactName(task) {
  return task.nombreContacto || (task.idContacto ? `Contacto #${task.idContacto}` : '—');
}

function userCanManageAll(user) {
  return user?.perfiles?.some((profile) =>
    ['Administrador', 'Corredor/Gerente'].includes(profile)
  ) === true;
}

function describeError(error) {
  if (!error) return null;
  const messages = {
    400: 'Revisá los datos ingresados y la fecha de vencimiento.',
    403: 'No tenés permiso para realizar esta acción.',
    404: 'No se encontró la tarea o el recurso vinculado, o no tenés acceso.',
    409: 'La tarea cambió de estado y ya no permite esta acción. Actualizá la lista.',
  };
  if (!messages[error.status]) return error;
  return {
    message: messages[error.status],
    details: error.status === 400 ? error.details : [],
  };
}

function TaskActions({ task, canEdit, canDelete, busy, onComplete, onCancel }) {
  const canComplete = canEdit && task.estado === 'PENDIENTE';
  const canCancel = canDelete && task.estado !== 'CANCELADA';

  return (
    <div className="task-actions">
      {canComplete && (
        <button
          className="button button-primary"
          type="button"
          disabled={busy}
          onClick={() => onComplete(task)}
        >
          Completar
        </button>
      )}
      {canCancel && (
        <button
          className="button button-danger"
          type="button"
          disabled={busy}
          onClick={() => onCancel(task)}
        >
          Cancelar
        </button>
      )}
      {!canComplete && !canCancel && <span className="muted">—</span>}
    </div>
  );
}

function initialTaskForm(prefill) {
  return {
    titulo: '',
    descripcion: '',
    fechaVencimiento: new Date().toISOString().slice(0, 10),
    idContacto: prefill?.idContacto ? String(prefill.idContacto) : '',
  };
}

export default function TasksPage() {
  const location = useLocation();
  const { user } = useAuth();
  const prefill = location.state?.taskPrefill;
  const [permissions, setPermissions] = useState(null);
  const [permissionsLoaded, setPermissionsLoaded] = useState(false);
  const [menuError, setMenuError] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [users, setUsers] = useState([]);
  const [selectedView, setSelectedView] = useState('pending');
  const [responsibleId, setResponsibleId] = useState('');
  const [form, setForm] = useState(() => initialTaskForm(prefill));
  const [contactSearch, setContactSearch] = useState(prefill?.nombreContacto || '');
  const [tasksLoading, setTasksLoading] = useState(true);
  const [contactsLoading, setContactsLoading] = useState(true);
  const [usersLoading, setUsersLoading] = useState(true);
  const [listError, setListError] = useState(null);
  const [contactsError, setContactsError] = useState(null);
  const [usersError, setUsersError] = useState(null);
  const [formError, setFormError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [busyTaskId, setBusyTaskId] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const canView = permissions?.puedeVer === true;
  const canCreate = permissions?.puedeCrear === true;
  const canEdit = permissions?.puedeEditar === true;
  const canDelete = permissions?.puedeEliminar === true;
  const canFilterByOwner = userCanManageAll(user);

  useEffect(() => {
    let active = true;
    getMenu()
      .then((menus) => {
        if (active) setPermissions(findTaskProgram(Array.isArray(menus) ? menus : []));
      })
      .catch((requestError) => {
        if (active) {
          setPermissions(null);
          setMenuError(requestError);
        }
      })
      .finally(() => {
        if (active) setPermissionsLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!permissionsLoaded) return undefined;
    if (!canView) {
      setTasks([]);
      setTasksLoading(false);
      return undefined;
    }

    let active = true;
    const filters = {
      ...(selectedView === 'pending' ? { estado: 'PENDIENTE' } : {}),
      ...(selectedView === 'overdue' ? { vencidas: true } : {}),
      ...(selectedView === 'completed' ? { estado: 'COMPLETADA' } : {}),
      ...(canFilterByOwner && responsibleId ? { idUsuario: Number(responsibleId) } : {}),
    };
    setTasksLoading(true);
    setListError(null);
    getTasks(filters)
      .then((result) => {
        if (active) setTasks(Array.isArray(result) ? result : []);
      })
      .catch((requestError) => {
        if (active) setListError(requestError);
      })
      .finally(() => {
        if (active) setTasksLoading(false);
      });
    return () => {
      active = false;
    };
  }, [canFilterByOwner, canView, permissionsLoaded, refreshKey, responsibleId, selectedView]);

  useEffect(() => {
    if (!permissionsLoaded) return undefined;
    if (!canCreate) {
      setContactsLoading(false);
      return undefined;
    }

    let active = true;
    setContactsLoading(true);
    setContactsError(null);
    getContacts()
      .then((result) => {
        if (active) setContacts(Array.isArray(result) ? result : []);
      })
      .catch((requestError) => {
        if (active) setContactsError(requestError);
      })
      .finally(() => {
        if (active) setContactsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [canCreate, permissionsLoaded]);

  useEffect(() => {
    if (!permissionsLoaded) return undefined;
    if (!canFilterByOwner || !canView) {
      setUsersLoading(false);
      return undefined;
    }

    let active = true;
    setUsersLoading(true);
    setUsersError(null);
    getAdminUsers()
      .then((result) => {
        if (active) setUsers(Array.isArray(result) ? result : []);
      })
      .catch((requestError) => {
        if (active) setUsersError(requestError);
      })
      .finally(() => {
        if (active) setUsersLoading(false);
      });
    return () => {
      active = false;
    };
  }, [canFilterByOwner, canView, permissionsLoaded]);

  const availableContacts = useMemo(() => {
    if (!form.idContacto || contacts.some((contact) => String(contact.id) === form.idContacto)) {
      return contacts;
    }
    return [
      ...contacts,
      {
        id: Number(form.idContacto),
        nombre: prefill?.nombreContacto || `Contacto #${form.idContacto}`,
      },
    ];
  }, [contacts, form.idContacto, prefill?.nombreContacto]);

  const filteredContacts = useMemo(() => {
    const search = contactSearch.trim().toLocaleLowerCase('es-AR');
    if (!search) return availableContacts;
    return availableContacts.filter((contact) =>
      formatContactOption(contact).toLocaleLowerCase('es-AR').includes(search)
    );
  }, [availableContacts, contactSearch]);

  const sortedTasks = useMemo(
    () => [...tasks].sort((a, b) => dateKey(a.fechaVencimiento).localeCompare(dateKey(b.fechaVencimiento))),
    [tasks]
  );

  function updateForm(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function updateContactSearch(event) {
    setContactSearch(event.target.value);
    setForm((current) => ({ ...current, idContacto: '' }));
  }

  async function submitTask(event) {
    event.preventDefault();
    setSubmitting(true);
    setFormError(null);
    setSuccess('');
    try {
      await createTask({
        titulo: form.titulo,
        fechaVencimiento: form.fechaVencimiento,
        ...(form.descripcion.trim() ? { descripcion: form.descripcion.trim() } : {}),
        ...(form.idContacto ? { idContacto: Number(form.idContacto) } : {}),
      });
      setForm(initialTaskForm(null));
      setContactSearch('');
      setSuccess('La tarea se creó correctamente.');
      setRefreshKey((current) => current + 1);
    } catch (requestError) {
      setFormError(requestError);
    } finally {
      setSubmitting(false);
    }
  }

  async function runTaskAction(task, request, message) {
    setBusyTaskId(task.id);
    setActionError(null);
    setSuccess('');
    try {
      await request();
      setSuccess(message);
      setRefreshKey((current) => current + 1);
    } catch (requestError) {
      setActionError(requestError);
      if (requestError.status === 404 || requestError.status === 409) {
        setRefreshKey((current) => current + 1);
      }
    } finally {
      setBusyTaskId(null);
    }
  }

  function handleComplete(task) {
    if (!window.confirm(`¿Completar la tarea "${task.titulo}"?`)) return;
    runTaskAction(task, () => completeTask(task.id), 'La tarea se marcó como completada.');
  }

  function handleCancel(task) {
    if (!window.confirm(`¿Cancelar la tarea "${task.titulo}"?`)) return;
    runTaskAction(task, () => cancelTask(task.id), 'La tarea se canceló.');
  }

  function renderTaskActions(task) {
    return (
      <TaskActions
        task={task}
        canEdit={canEdit}
        canDelete={canDelete}
        busy={busyTaskId === task.id}
        onComplete={handleComplete}
        onCancel={handleCancel}
      />
    );
  }

  return (
    <section className="page-section tasks-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Seguimiento</p>
          <h1>Mis tareas</h1>
          <p className="muted">Organizá los seguimientos por fecha de vencimiento.</p>
        </div>
      </div>

      {menuError && <ApiErrorMessage error={describeError(menuError)} />}
      {!permissionsLoaded && <p className="muted" role="status">Cargando permisos…</p>}
      {permissionsLoaded && permissions && !canView && !canCreate && (
        <div className="notice notice-info" role="status">
          No tenés permisos para consultar ni crear tareas.
        </div>
      )}
      {permissionsLoaded && !permissions && !menuError && (
        <div className="notice notice-info" role="status">
          No hay permisos configurados para Mis tareas.
        </div>
      )}

      {canCreate && (
        <section className="contact-card">
          <h2>Crear tarea</h2>
          <form className="form-grid task-form" onSubmit={submitTask}>
            <label className="col-12 col-md-6 col-lg-4 field">
              <span>Título</span>
              <input
                name="titulo"
                required
                maxLength="150"
                value={form.titulo}
                onChange={updateForm}
              />
            </label>
            <label className="col-12 col-md-6 col-lg-4 field">
              <span>Fecha de vencimiento</span>
              <input
                name="fechaVencimiento"
                type="date"
                min={new Date().toISOString().slice(0, 10)}
                required
                value={form.fechaVencimiento}
                onChange={updateForm}
              />
            </label>
            <label className="col-12 col-md-6 col-lg-4 field">
              <span>Buscar contacto (opcional)</span>
              <input
                type="search"
                value={contactSearch}
                onChange={updateContactSearch}
                placeholder="Apellido, nombre o razón social"
                aria-label="Buscar contacto por nombre"
              />
            </label>
            <label className="col-12 col-md-6 col-lg-4 field">
              <span>Contacto</span>
              <select
                name="idContacto"
                value={form.idContacto}
                onChange={updateForm}
                disabled={contactsLoading}
              >
                <option value="">Sin contacto</option>
                {filteredContacts.map((contact) => (
                  <option key={contact.id} value={contact.id}>
                    {formatContactOption(contact)}
                  </option>
                ))}
              </select>
            </label>
            <label className="col-12 field">
              <span>Descripción (opcional)</span>
              <textarea
                name="descripcion"
                rows="3"
                value={form.descripcion}
                onChange={updateForm}
              />
            </label>
            <div className="col-12 task-form-actions">
              <button className="button button-primary" type="submit" disabled={submitting}>
                {submitting ? 'Guardando…' : 'Crear tarea'}
              </button>
            </div>
          </form>
          {contactsLoading && <p className="muted" role="status">Cargando contactos…</p>}
          {contactsError && <ApiErrorMessage error={describeError(contactsError)} />}
          {formError && <ApiErrorMessage error={describeError(formError)} />}
        </section>
      )}

      {canView && (
        <section className="contact-card">
          <div className="contact-card-heading task-list-heading">
            <div>
              <h2>Tareas</h2>
              <p className="muted">Ordenadas por fecha de vencimiento.</p>
            </div>
            {canFilterByOwner && (
              <label className="field task-owner-filter">
                <span>Responsable</span>
                <select
                  value={responsibleId}
                  onChange={(event) => setResponsibleId(event.target.value)}
                  disabled={usersLoading || Boolean(usersError)}
                >
                  <option value="">Todos</option>
                  {users.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.nombreUsuario}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          <div className="task-filter-tabs" role="group" aria-label="Filtrar tareas">
            {taskViews.map((view) => (
              <button
                key={view.id}
                className={`button ${selectedView === view.id ? 'button-primary' : 'button-secondary'}`}
                type="button"
                aria-pressed={selectedView === view.id}
                onClick={() => setSelectedView(view.id)}
              >
                {view.label}
              </button>
            ))}
          </div>

          {usersError && <ApiErrorMessage error={describeError(usersError)} />}
          {listError && <ApiErrorMessage error={describeError(listError)} />}
          {actionError && <ApiErrorMessage error={describeError(actionError)} />}
          {success && <div className="notice notice-success" role="status">{success}</div>}
          {tasksLoading ? (
            <p className="muted" role="status">Cargando tareas…</p>
          ) : !listError && sortedTasks.length === 0 ? (
            <p className="empty-state">No hay tareas para estos filtros.</p>
          ) : !listError ? (
            <>
              <div className="table-scroll task-table-desktop">
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Vencimiento</th>
                      <th scope="col">Título</th>
                      <th scope="col">Contacto</th>
                      <th scope="col">Estado</th>
                      <th scope="col">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedTasks.map((task) => (
                      <tr key={task.id}>
                        <td>
                          <time dateTime={dateKey(task.fechaVencimiento)}>
                            {formatTaskDate(task.fechaVencimiento)}
                          </time>
                          {isOverdue(task) && <span className="task-overdue-label">Vencida</span>}
                        </td>
                        <td>{task.titulo}</td>
                        <td>
                          {task.idContacto ? (
                            <Link to={`/contactos/${task.idContacto}`}>{taskContactName(task)}</Link>
                          ) : '—'}
                        </td>
                        <td><span className="task-status">{formatEnum(task.estado)}</span></td>
                        <td>{renderTaskActions(task)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="task-cards-mobile">
                {sortedTasks.map((task) => (
                  <article className="task-card" key={task.id}>
                    <div className="task-card-heading">
                      <h3>{task.titulo}</h3>
                      <span className="task-status">{formatEnum(task.estado)}</span>
                    </div>
                    <p className="task-card-due">
                      <strong>Vencimiento:</strong> {formatTaskDate(task.fechaVencimiento)}
                      {isOverdue(task) && <span className="task-overdue-label">Vencida</span>}
                    </p>
                    <p>
                      <strong>Contacto:</strong>{' '}
                      {task.idContacto ? (
                        <Link to={`/contactos/${task.idContacto}`}>{taskContactName(task)}</Link>
                      ) : '—'}
                    </p>
                    {renderTaskActions(task)}
                  </article>
                ))}
              </div>
            </>
          ) : null}
        </section>
      )}
    </section>
  );
}
