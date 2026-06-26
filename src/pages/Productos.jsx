import { useState, useEffect, useCallback } from 'react';
import { api } from '../services/apiConfig';
import { formatOptionLabel } from '../utils/formatters';

const API = '/productos';

const unidades = ['UNIDAD', 'BOLSA', 'TONELADA', 'BARRA', 'MILLAR', 'METRO', 'METRO_CUBICO'];
const tiposCarga = ['GENERAL', 'MATERIAL_SUELTO'];

const emptyForm = {
    nombre: '',
    descripcion: '',
    precio: '',
    pesoUnitarioKg: '',
    unidadMedida: unidades[0],
    tipoCarga: tiposCarga[0],
};

export default function Productos() {
    const [productos, setProductos] = useState([]);
    const [form, setForm] = useState(emptyForm);
    const [editingId, setEditingId] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);

    const loadProductos = useCallback(async () => {
        setLoading(true);
        try {
            const response = await api.get(`${API}/listar`);
            setProductos(response.data);
        } catch {
            setError('No se pudo conectar con el catálogo de productos');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        loadProductos();
    }, [loadProductos]);

    const openCreate = () => {
        setForm(emptyForm);
        setEditingId(null);
        setShowForm(true);
    };

    const openEdit = (producto) => {
        setForm({
            nombre: producto.nombre,
            descripcion: producto.descripcion,
            precio: producto.precio,
            pesoUnitarioKg: producto.pesoUnitarioKg,
            unidadMedida: producto.unidadMedida,
            tipoCarga: producto.tipoCarga,
        });
        setEditingId(producto.id);
        setShowForm(true);
    };

    const closeForm = () => {
        setShowForm(false);
        setError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        const payload = {
            ...form,
            precio: Number(form.precio),
            pesoUnitarioKg: Number(form.pesoUnitarioKg),
        };
        try {
            if (editingId) {
                await api.put(`${API}/actualizar/${editingId}`, payload);
            } else {
                await api.post(`${API}/crear`, payload);
            }
            closeForm();
            loadProductos();
        } catch {
            setError('No se pudo guardar el producto');
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('¿Eliminar este producto del catálogo?')) return;
        try {
            await api.delete(`${API}/eliminar/${id}`);
            loadProductos();
        } catch {
            setError('No se pudo eliminar el producto');
        }
    };

    return (
        <div className="page productos-page">
            <header className="page-header">
                <div>
                    <span className="login-tag">Construmax S.A.C.</span>
                    <h1>Productos</h1>
                </div>
                <button className="btn btn-primary" onClick={openCreate}>
                    Nuevo producto
                </button>
            </header>

            {error && <p className="error-text">{error}</p>}

            <div className="card table-wrap productos-table-card">
                {loading ? (
                    <p className="empty-state">Cargando productos...</p>
                ) : productos.length === 0 ? (
                    <p className="empty-state">No hay productos registrados</p>
                ) : (
                    <table className="productos-table">
                        <thead>
                        <tr>
                            <th>Nombre</th>
                            <th>Descripción</th>
                            <th>Precio</th>
                            <th>Peso (kg)</th>
                            <th>Unidad</th>
                            <th>Carga</th>
                            <th></th>
                        </tr>
                        </thead>
                        <tbody>
                        {productos.map((p) => (
                            <tr key={p.id}>
                                <td>{p.nombre}</td>
                                <td>{p.descripcion}</td>
                                <td>S/ {Number(p.precio).toFixed(2)}</td>
                                <td>{p.pesoUnitarioKg}</td>
                                <td>{formatOptionLabel(p.unidadMedida)}</td>
                                <td>{formatOptionLabel(p.tipoCarga)}</td>
                                <td className="row-actions">
                                    <button className="btn btn-ghost" onClick={() => openEdit(p)}>Editar</button>
                                    <button className="btn btn-danger" onClick={() => handleDelete(p.id)}>Eliminar</button>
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
                        <h2>{editingId ? 'Editar producto' : 'Nuevo producto'}</h2>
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
                                <label>Descripción</label>
                                <input
                                    value={form.descripcion}
                                    onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                                    required
                                />
                            </div>

                            <div className="field">
                                <label>Precio</label>
                                <input
                                    type="number"
                                    step="0.1"
                                    min="0.1"
                                    value={form.precio}
                                    onChange={(e) => setForm({ ...form, precio: e.target.value })}
                                    required
                                />
                            </div>

                            <div className="field">
                                <label>Peso unitario (kg)</label>
                                <input
                                    type="number"
                                    step="0.1"
                                    min="0.1"
                                    value={form.pesoUnitarioKg}
                                    onChange={(e) => setForm({ ...form, pesoUnitarioKg: e.target.value })}
                                    required
                                />
                            </div>

                            <div className="field">
                                <label>Unidad de medida</label>
                                <select
                                    value={form.unidadMedida}
                                    onChange={(e) => setForm({ ...form, unidadMedida: e.target.value })}
                                >
                                    {unidades.map((u) => (
                                        <option key={u} value={u}>{formatOptionLabel(u)}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="field">
                                <label>Tipo de carga</label>
                                <select
                                    value={form.tipoCarga}
                                    onChange={(e) => setForm({ ...form, tipoCarga: e.target.value })}
                                >
                                    {tiposCarga.map((t) => (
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
