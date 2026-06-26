import { useState, useEffect, useCallback } from 'react';
import { api } from '../services/apiConfig';
import { formatOptionLabel } from '../utils/formatters';

const API = '/inventarios';

const emptyForm = { productoId: '', stockDisponible: '', stockMinimo: '' };

export default function Inventario() {
    const [inventario, setInventario] = useState([]);
    const [productos, setProductos] = useState([]);
    const [form, setForm] = useState(emptyForm);
    const [editingId, setEditingId] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [ajuste, setAjuste] = useState({});
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);

    const loadData = useCallback(async ({ showConnectionError = true } = {}) => {
        setLoading(true);
        try {
            const [inventarioRes, productosRes] = await Promise.all([
                api.get(`${API}/list`),
                api.get('/productos/listar'),
            ]);
            setInventario(inventarioRes.data);
            setProductos(productosRes.data);
            return { inventario: inventarioRes.data, productos: productosRes.data };
        } catch {
            if (showConnectionError) {
                setError('No se pudo conectar con el servicio de inventario');
            }
            return null;
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        loadData();
    }, [loadData]);

    const nombreProducto = (productoId) => {
        const producto = productos.find((p) => p.id === productoId);
        return producto ? formatOptionLabel(producto.nombre) : `Producto #${productoId}`;
    };

    const productoInfo = (productoId) => productos.find((p) => p.id === productoId);

    const productoDetalle = (productoId) => {
        const producto = productoInfo(productoId);
        if (!producto) return '';
        return [producto.unidadMedida, producto.tipoCarga].filter(Boolean).map(formatOptionLabel).join(' · ');
    };

    const productosConInventario = new Set(inventario.map((i) => i.productoId));

    const productosDisponibles = productos.filter(
        (p) => !productosConInventario.has(p.id) || p.id === Number(form.productoId)
    );

    const sinProductosDisponibles = !editingId && productosDisponibles.length === 0;

    const openCreate = () => {
        setForm(emptyForm);
        setEditingId(null);
        setShowForm(true);
    };

    const openEdit = (item) => {
        setForm({
            productoId: item.productoId,
            stockDisponible: item.stockDisponible,
            stockMinimo: item.stockMinimo,
        });
        setEditingId(item.id);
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
            productoId: Number(form.productoId),
            stockDisponible: Number(form.stockDisponible),
            stockMinimo: Number(form.stockMinimo),
        };
        try {
            if (editingId) {
                await api.patch(`${API}/actualizar/${editingId}`, payload);
            } else {
                await api.post(`${API}/crear`, payload);
            }
            closeForm();
            await loadData();
        } catch {
            const refreshed = await loadData({ showConnectionError: false });
            const guardado = refreshed?.inventario?.some((item) => (
                editingId ? item.id === editingId : item.productoId === payload.productoId
            ));

            if (guardado) {
                closeForm();
                setError('');
                return;
            }

            setError('No se pudo guardar el registro de inventario');
        }
    };

    const ajustarStock = async (productoId, tipo) => {
        const cantidad = Number(ajuste[productoId]);
        if (!cantidad || cantidad <= 0) {
            setError('Ingresa una cantidad válida para ajustar el stock');
            return;
        }
        try {
            const ruta = tipo === 'aumentar' ? 'aumentar' : 'descontar';
            await api.put(`${API}/${ruta}/${productoId}?cantidad=${cantidad}`);
            setAjuste({ ...ajuste, [productoId]: '' });
            loadData();
        } catch {
            setError('No se pudo ajustar el stock');
        }
    };

    return (
        <div className="page inventario-page">
            <header className="page-header">
                <div>
                    <span className="login-tag">Construmax S.A.C.</span>
                    <h1>Inventario</h1>
                </div>
                <button className="btn btn-primary" onClick={openCreate}>
                    Nuevo registro
                </button>
            </header>

            {error && <p className="error-text">{error}</p>}

            <div className="card table-wrap inventario-table-card">
                {loading ? (
                    <p className="empty-state">Cargando inventario...</p>
                ) : inventario.length === 0 ? (
                    <p className="empty-state">No hay registros de inventario</p>
                ) : (
                    <table className="inventario-table">
                        <thead>
                            <tr>
                                <th>Producto</th>
                                <th>Unidad</th>
                                <th>Carga</th>
                                <th>Stock disponible</th>
                                <th>Stock mínimo</th>
                                <th>Ajustar</th>
                            <th></th>
                        </tr>
                        </thead>
                        <tbody>
                        {inventario.map((item) => (
                            <tr key={item.id}>
                                <td>
                                    <strong>{nombreProducto(item.productoId)}</strong>
                                    {productoDetalle(item.productoId) && (
                                        <small>{productoDetalle(item.productoId)}</small>
                                    )}
                                </td>
                                <td>{formatOptionLabel(productoInfo(item.productoId)?.unidadMedida)}</td>
                                <td>{formatOptionLabel(productoInfo(item.productoId)?.tipoCarga)}</td>
                                <td>
                    <span className={`badge ${item.stockDisponible <= item.stockMinimo ? 'badge-inactive' : 'badge-active'}`}>
                      {item.stockDisponible}
                    </span>
                                </td>
                                <td>{item.stockMinimo}</td>
                                <td className="row-actions">
                                    <input
                                        type="number"
                                        min="1"
                                        placeholder="Cantidad"
                                        style={{ width: 90, padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 8 }}
                                        value={ajuste[item.productoId] || ''}
                                        onChange={(e) => setAjuste({ ...ajuste, [item.productoId]: e.target.value })}
                                    />
                                    <button className="btn btn-ghost" onClick={() => ajustarStock(item.productoId, 'aumentar')}>+</button>
                                    <button className="btn btn-ghost" onClick={() => ajustarStock(item.productoId, 'descontar')}>-</button>
                                </td>
                                <td className="row-actions">
                                    <button className="btn btn-ghost" onClick={() => openEdit(item)}>Editar</button>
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
                        <h2>{editingId ? 'Editar registro' : 'Nuevo registro de inventario'}</h2>
                        <form className="form-grid" onSubmit={handleSubmit}>
                            <div className="field">
                                <label>Producto</label>
                                <select
                                    value={form.productoId}
                                    onChange={(e) => setForm({ ...form, productoId: e.target.value })}
                                    disabled={!!editingId}
                                    required
                                >
                                    <option value="" disabled>Selecciona un producto</option>
                                    {productosDisponibles.map((p) => (
                                        <option key={p.id} value={p.id}>
                                            {formatOptionLabel(p.nombre)}
                                            {p.unidadMedida ? ` - ${formatOptionLabel(p.unidadMedida)}` : ''}
                                            {p.tipoCarga ? ` - ${formatOptionLabel(p.tipoCarga)}` : ''}
                                        </option>
                                    ))}
                                </select>
                                {!editingId && productosDisponibles.length === 0 && (
                                    <p className="error-text" style={{ marginBottom: 0 }}>
                                        Todos los productos ya tienen un registro de inventario
                                    </p>
                                )}
                            </div>

                            <div className="field">
                                <label>Stock disponible</label>
                                <input
                                    type="number"
                                    step="0.1"
                                    min="0"
                                    value={form.stockDisponible}
                                    onChange={(e) => setForm({ ...form, stockDisponible: e.target.value })}
                                    required
                                />
                            </div>

                            <div className="field">
                                <label>Stock mínimo</label>
                                <input
                                    type="number"
                                    step="0.1"
                                    min="0"
                                    value={form.stockMinimo}
                                    onChange={(e) => setForm({ ...form, stockMinimo: e.target.value })}
                                    required
                                />
                            </div>

                            <div className="modal-actions">
                                <button className="btn btn-ghost" type="button" onClick={closeForm}>Cancelar</button>
                                <button className="btn btn-primary" type="submit" disabled={sinProductosDisponibles}>
                                    Guardar
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
