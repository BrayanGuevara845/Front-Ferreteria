import { useState, useEffect, useCallback } from 'react';
import { api } from '../services/apiConfig';
import { formatOptionLabel } from '../utils/formatters';

const API = '/repartidores';

const estados = ['DISPONIBLE', 'ASIGNADO', 'EN_RUTA', 'INACTIVO'];

export default function Repartidores() {
    const [repartidores, setRepartidores] = useState([]);
    const [form, setForm] = useState({ nombre: '', apellido: '' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);

    const loadRepartidores = useCallback(async () => {
        setLoading(true);
        try {
            const response = await api.get(`${API}/listar`);
            setRepartidores(response.data);
        } catch {
            setError('No se pudo conectar con el servicio de repartidores');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        loadRepartidores();
    }, [loadRepartidores]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        try {
            await api.post(`${API}/crear`, form);
            setForm({ nombre: '', apellido: '' });
            loadRepartidores();
        } catch {
            setError('No se pudo registrar el repartidor');
        }
    };

    const cambiarEstado = async (id, estado) => {
        try {
            await api.put(`${API}/estado/${id}?estado=${estado}`);
            loadRepartidores();
        } catch {
            setError('No se pudo cambiar el estado del repartidor');
        }
    };

    const habilitar = async (id) => {
        try {
            await api.put(`${API}/habilitar/${id}`);
            loadRepartidores();
        } catch {
            setError('No se pudo habilitar el repartidor');
        }
    };

    return (
        <div className="page">
            <header className="page-header">
                <div>
                    <span className="login-tag">Construmax S.A.C.</span>
                    <h1>Repartidores</h1>
                </div>
            </header>

            <div className="card" style={{ padding: 20, marginBottom: 20 }}>
                <h2 style={{ marginTop: 0, fontSize: 16 }}>Nuevo repartidor</h2>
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
                        <label>Apellido</label>
                        <input
                            value={form.apellido}
                            onChange={(e) => setForm({ ...form, apellido: e.target.value })}
                            required
                        />
                    </div>
                    <div className="modal-actions">
                        <button className="btn btn-primary" type="submit">Registrar</button>
                    </div>
                </form>
            </div>

            {error && <p className="error-text">{error}</p>}

            <div className="card table-wrap">
                {loading ? (
                    <p className="empty-state">Cargando repartidores...</p>
                ) : repartidores.length === 0 ? (
                    <p className="empty-state">No hay repartidores registrados</p>
                ) : (
                    <table>
                        <thead>
                        <tr>
                            <th>Nombre</th>
                            <th>Apellido</th>
                            <th>Estado</th>
                            <th></th>
                        </tr>
                        </thead>
                        <tbody>
                        {repartidores.map((r) => (
                            <tr key={r.id}>
                                <td>{r.nombre}</td>
                                <td>{r.apellido}</td>
                                <td>
                    <span className={`badge ${r.estado === 'DISPONIBLE' ? 'badge-active' : 'badge-inactive'}`}>
                      {formatOptionLabel(r.estado)}
                    </span>
                                </td>
                                <td className="row-actions">
                                    <select
                                        value=""
                                        onChange={(e) => e.target.value && cambiarEstado(r.id, e.target.value)}
                                    >
                                        <option value="">Cambiar estado</option>
                                        {estados.map((e) => (
                                            <option key={e} value={e}>{formatOptionLabel(e)}</option>
                                        ))}
                                    </select>
                                    <button className="btn btn-ghost" onClick={() => habilitar(r.id)}>
                                        Habilitar
                                    </button>
                                </td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}
