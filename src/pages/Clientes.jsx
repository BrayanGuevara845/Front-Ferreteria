import { useState, useEffect, useCallback } from 'react';
import { api } from '../services/apiConfig';
import { formatOptionLabel } from '../utils/formatters';

const API = '/clientes';

const emptyForm = { nombre: '', telefono: '', direccion: '', estado: 'ACTIVO' };

export default function Clientes() {
    const [clientes, setClientes] = useState([]);
    const [form, setForm] = useState(emptyForm);
    const [editingId, setEditingId] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [search, setSearch] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);

    const loadClientes = useCallback(async () => {
        setLoading(true);
        try {
            const response = await api.get(`${API}/list`);
            setClientes(response.data);
        } catch {
            setError('No se pudo conectar con el servicio de clientes');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        loadClientes();
    }, [loadClientes]);

    const openCreate = () => {
        setForm(emptyForm);
        setEditingId(null);
        setShowForm(true);
    };

    const openEdit = (cliente) => {
        setForm({
            nombre: cliente.nombre,
            telefono: cliente.telefono,
            direccion: cliente.direccion,
            estado: cliente.estado,
        });
        setEditingId(cliente.id);
        setShowForm(true);
    };

    const closeForm = () => {
        setShowForm(false);
        setError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        try {
            if (editingId) {
                await api.put(`${API}/update/${editingId}`, form);
            } else {
                await api.post(`${API}/create`, form);
            }
            closeForm();
            loadClientes();
        } catch (err) {
            setError(err.response?.data || 'No se pudo guardar el cliente');
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('¿Eliminar este cliente?')) return;
        try {
            await api.delete(`${API}/delete/${id}`);
            loadClientes();
        } catch {
            setError('No se pudo eliminar el cliente');
        }
    };

    const handleSearch = async (e) => {
        e.preventDefault();
        if (!search.trim()) return loadClientes();
        setLoading(true);
        try {
            const response = await api.get(`${API}/telefono/${search.trim()}`);
            setClientes([response.data]);
            setError('');
        } catch {
            setClientes([]);
            setError(`Cliente con teléfono ${search.trim()} no encontrado`);
        } finally {
            setLoading(false);
        }
    };

    const clearSearch = () => {
        setSearch('');
        loadClientes();
    };

    return (
        <div className="page">
            <header className="page-header">
                <div>
                    <span className="login-tag">Construmax S.A.C.</span>
                    <h1>Clientes</h1>
                </div>
                <button className="btn btn-primary" onClick={openCreate}>
                    Nuevo cliente
                </button>
            </header>

            <form className="search-bar" onSubmit={handleSearch}>
                <input
                    placeholder="Buscar por teléfono"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
                <button className="btn btn-ghost" type="submit">Buscar</button>
                <button className="btn btn-ghost" type="button" onClick={clearSearch}>
                    Limpiar
                </button>
            </form>

            {error && <p className="error-text">{error}</p>}

            <div className="card table-wrap">
                {loading ? (
                    <p className="empty-state">Cargando clientes...</p>
                ) : clientes.length === 0 ? (
                    <p className="empty-state">No hay clientes registrados</p>
                ) : (
                    <table>
                        <thead>
                        <tr>
                            <th>Nombre</th>
                            <th>Teléfono</th>
                            <th>Dirección</th>
                            <th>Estado</th>
                            <th></th>
                        </tr>
                        </thead>
                        <tbody>
                        {clientes.map((c) => (
                            <tr key={c.id}>
                                <td>{c.nombre}</td>
                                <td>{c.telefono}</td>
                                <td>{c.direccion}</td>
                                <td>
                    <span className={`badge ${c.estado === 'ACTIVO' ? 'badge-active' : 'badge-inactive'}`}>
                      {formatOptionLabel(c.estado)}
                    </span>
                                </td>
                                <td className="row-actions">
                                    <button className="btn btn-ghost" onClick={() => openEdit(c)}>Editar</button>
                                    <button className="btn btn-danger" onClick={() => handleDelete(c.id)}>Eliminar</button>
                                </td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                )}
            </div>

            {showForm && (
                <div className="modal-overlay" onClick={closeForm}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <h2>{editingId ? 'Editar cliente' : 'Nuevo cliente'}</h2>
                        <form className="form-grid" onSubmit={handleSubmit}>
                            <div className="field">
                                <label>Nombre</label>
                                <input
                                    value={form.nombre}
                                    onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                                    required
                                />
                            </div>

                            <div className="field">
                                <label>Teléfono</label>
                                <input
                                    value={form.telefono}
                                    onChange={(e) => setForm({ ...form, telefono: e.target.value })}
                                    maxLength={9}
                                    required
                                />
                            </div>

                            <div className="field">
                                <label>Dirección</label>
                                <input
                                    value={form.direccion}
                                    onChange={(e) => setForm({ ...form, direccion: e.target.value })}
                                    required
                                />
                            </div>

                            <div className="field">
                                <label>Estado</label>
                                <select
                                    value={form.estado}
                                    onChange={(e) => setForm({ ...form, estado: e.target.value })}
                                >
                                    <option value="ACTIVO">{formatOptionLabel('ACTIVO')}</option>
                                    <option value="INACTIVO">{formatOptionLabel('INACTIVO')}</option>
                                </select>
                            </div>

                            <div className="modal-actions">
                                <button className="btn btn-ghost" type="button" onClick={closeForm}>Cancelar</button>
                                <button className="btn btn-primary" type="submit">Guardar</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
