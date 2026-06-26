import { useState, useEffect, useCallback } from 'react';
import { api } from '../services/apiConfig';
import { formatOptionLabel } from '../utils/formatters';

const API = '/vehiculos';

const tipos = ['CAMIONETA', 'CAMION', 'VOLQUETE'];
const estados = ['DISPONIBLE', 'ASIGNADO', 'EN_RUTA', 'MANTENIMIENTO'];

const emptyForm = { placa: '', modelo: '', capacidadMaximaKg: '', tipoVehiculo: tipos[0] };

export default function Vehiculos() {
    const [vehiculos, setVehiculos] = useState([]);
    const [form, setForm] = useState(emptyForm);
    const [editingId, setEditingId] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);

    const loadVehiculos = useCallback(async () => {
        setLoading(true);
        try {
            const response = await api.get(API);
            setVehiculos(response.data);
        } catch {
            setError('No se pudo conectar con el servicio de vehículos');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        loadVehiculos();
    }, [loadVehiculos]);

    const openCreate = () => {
        setForm(emptyForm);
        setEditingId(null);
        setShowForm(true);
    };

    const openEdit = (vehiculo) => {
        setForm({
            placa: vehiculo.placa,
            modelo: vehiculo.modelo,
            capacidadMaximaKg: vehiculo.capacidadMaximaKg,
            tipoVehiculo: vehiculo.tipoVehiculo,
        });
        setEditingId(vehiculo.id);
        setShowForm(true);
    };

    const closeForm = () => {
        setShowForm(false);
        setError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        const payload = { ...form, capacidadMaximaKg: Number(form.capacidadMaximaKg) };
        try {
            if (editingId) {
                await api.put(`${API}/actualizar/${editingId}`, payload);
            } else {
                await api.post(`${API}/crear`, payload);
            }
            closeForm();
            loadVehiculos();
        } catch {
            setError('No se pudo guardar el vehículo');
        }
    };

    const enviarAMantenimiento = async (id) => {
        try {
            await api.patch(`${API}/mantenimiento/${id}`);
            loadVehiculos();
        } catch {
            setError('No se pudo actualizar el vehículo');
        }
    };

    const cambiarEstado = async (id, estado) => {
        try {
            await api.put(`${API}/estado/${id}?estado=${estado}`);
            loadVehiculos();
        } catch {
            setError('No se pudo cambiar el estado del vehículo');
        }
    };

    return (
        <div className="page">
            <header className="page-header">
                <div>
                    <span className="login-tag">Construmax S.A.C.</span>
                    <h1>Vehículos</h1>
                </div>
                <button className="btn btn-primary" onClick={openCreate}>
                    Nuevo vehículo
                </button>
            </header>

            {error && <p className="error-text">{error}</p>}

            <div className="card table-wrap">
                {loading ? (
                    <p className="empty-state">Cargando vehículos...</p>
                ) : vehiculos.length === 0 ? (
                    <p className="empty-state">No hay vehículos registrados</p>
                ) : (
                    <table>
                        <thead>
                        <tr>
                            <th>Placa</th>
                            <th>Modelo</th>
                            <th>Capacidad</th>
                            <th>Tipo</th>
                            <th>Estado</th>
                            <th></th>
                        </tr>
                        </thead>
                        <tbody>
                        {vehiculos.map((v) => (
                            <tr key={v.id}>
                                <td>{v.placa}</td>
                                <td>{v.modelo}</td>
                                <td>{v.capacidadMaximaKg} kg</td>
                                <td>{formatOptionLabel(v.tipoVehiculo)}</td>
                                <td>
                    <span className={`badge ${v.estado === 'DISPONIBLE' ? 'badge-active' : 'badge-inactive'}`}>
                      {formatOptionLabel(v.estado)}
                    </span>
                                </td>
                                <td className="row-actions">
                                    <button className="btn btn-ghost" onClick={() => openEdit(v)}>Editar</button>
                                    <select
                                        value=""
                                        onChange={(e) => e.target.value && cambiarEstado(v.id, e.target.value)}
                                    >
                                        <option value="">Cambiar estado</option>
                                        {estados.map((e) => (
                                            <option key={e} value={e}>{formatOptionLabel(e)}</option>
                                        ))}
                                    </select>
                                    <button className="btn btn-danger" onClick={() => enviarAMantenimiento(v.id)}>
                                        Mantenimiento
                                    </button>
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
                        <h2>{editingId ? 'Editar vehículo' : 'Nuevo vehículo'}</h2>
                        <form className="form-grid" onSubmit={handleSubmit}>
                            <div className="field">
                                <label>Placa</label>
                                <input
                                    value={form.placa}
                                    onChange={(e) => setForm({ ...form, placa: e.target.value })}
                                    placeholder="CMT-301"
                                    required
                                />
                            </div>

                            <div className="field">
                                <label>Modelo</label>
                                <input
                                    value={form.modelo}
                                    onChange={(e) => setForm({ ...form, modelo: e.target.value })}
                                    required
                                />
                            </div>

                            <div className="field">
                                <label>Capacidad máxima (kg)</label>
                                <input
                                    type="number"
                                    step="0.1"
                                    min="0.1"
                                    value={form.capacidadMaximaKg}
                                    onChange={(e) => setForm({ ...form, capacidadMaximaKg: e.target.value })}
                                    required
                                />
                            </div>

                            <div className="field">
                                <label>Tipo de vehículo</label>
                                <select
                                    value={form.tipoVehiculo}
                                    onChange={(e) => setForm({ ...form, tipoVehiculo: e.target.value })}
                                >
                                    {tipos.map((t) => (
                                        <option key={t} value={t}>{formatOptionLabel(t)}</option>
                                    ))}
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
