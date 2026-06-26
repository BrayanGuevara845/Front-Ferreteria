import { useState, useEffect, useCallback } from 'react';
import { api } from '../services/apiConfig';
import { formatOptionLabel } from '../utils/formatters';

const API = '/pedidos';

const estados = ['REGISTRADO', 'PENDIENTE_ASIGNACION', 'ASIGNADO', 'EN_RUTA', 'ENTREGADO', 'CANCELADO'];

const emptyDetalle = { productoId: '', cantidad: '' };
const emptyForm = { clienteId: '', detalles: [{ ...emptyDetalle }] };

export default function Pedidos() {
    const [pedidos, setPedidos] = useState([]);
    const [clientes, setClientes] = useState([]);
    const [productos, setProductos] = useState([]);
    const [inventario, setInventario] = useState([]);
    const [filtroEstado, setFiltroEstado] = useState('');
    const [form, setForm] = useState(emptyForm);
    const [showForm, setShowForm] = useState(false);
    const [detalle, setDetalle] = useState(null);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);
    const [disponibles, setDisponibles] = useState({ vehiculos: null, repartidores: null });

    const loadBase = useCallback(async () => {
        try {
            const [clientesRes, productosRes, inventarioRes] = await Promise.all([
                api.get('/clientes/list'),
                api.get('/productos/listar'),
                api.get('/inventarios/list'),
            ]);
            setClientes(clientesRes.data);
            setProductos(productosRes.data);
            setInventario(inventarioRes.data);
        } catch {
            setError('No se pudo cargar clientes, productos o inventario');
        }
    }, []);

    const stockDeProducto = (productoId) => {
        const registro = inventario.find((i) => i.productoId === Number(productoId));
        return registro ? registro.stockDisponible : null;
    };

    const loadPedidos = useCallback(async (estado) => {
        setLoading(true);
        try {
            const url = estado ? `${API}/estado/${estado}` : API;
            const response = await api.get(url);
            setPedidos(response.data);
            return response.data;
        } catch {
            setError('No se pudo conectar con el servicio de pedidos');
            return null;
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        loadBase();
        // eslint-disable-next-line react-hooks/set-state-in-effect
        loadPedidos('');
    }, [loadBase, loadPedidos]);

    const handleFiltro = (estado) => {
        setFiltroEstado(estado);
        loadPedidos(estado);
    };

    const openCreate = () => {
        setForm(emptyForm);
        setShowForm(true);
    };

    const closeForm = () => {
        setShowForm(false);
        setError('');
    };

    const addDetalleRow = () => {
        setForm({ ...form, detalles: [...form.detalles, { ...emptyDetalle }] });
    };

    const removeDetalleRow = (index) => {
        setForm({ ...form, detalles: form.detalles.filter((_, i) => i !== index) });
    };

    const updateDetalleRow = (index, field, value) => {
        const detalles = form.detalles.map((d, i) => (i === index ? { ...d, [field]: value } : d));
        setForm({ ...form, detalles });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        const payload = {
            clienteId: Number(form.clienteId),
            detalles: form.detalles.map((d) => ({
                productoId: Number(d.productoId),
                cantidad: Number(d.cantidad),
            })),
        };
        try {
            await api.post(`${API}/crear`, payload);
            closeForm();
            loadPedidos(filtroEstado);
            loadBase();
        } catch (err) {
            setError(err.response?.data?.message || err.response?.data || 'No se pudo registrar el pedido');
        }
    };

    const verificarDisponibles = async () => {
        try {
            const [vRes, rRes] = await Promise.all([
                api.get('/vehiculos/disponibles'),
                api.get('/repartidores/disponibles'),
            ]);
            return { vehiculos: vRes.data.length, repartidores: rRes.data.length };
        } catch {
            return { vehiculos: 0, repartidores: 0 };
        }
    };

    const ejecutarAccion = async (id, accion, estadoPrevio) => {
        setError('');

        // Pre-validación antes de intentar asignar
        if (accion === 'asignarPedido') {
            const disp = await verificarDisponibles();
            setDisponibles(disp);
            if (disp.vehiculos === 0 || disp.repartidores === 0) {
                const faltaV = disp.vehiculos === 0 ? 'vehículos disponibles' : '';
                const faltaR = disp.repartidores === 0 ? 'repartidores disponibles' : '';
                const faltan = [faltaV, faltaR].filter(Boolean).join(' ni ');
                setError(
                    `No se puede asignar: no hay ${faltan}. ` +
                    `Ve a la sección Vehículos o Repartidores y cambia el estado a "Disponible" o usa el botón Habilitar.`
                );
                return;
            }
        }

        try {
            const response = await api.post(`${API}/${accion}/${id}`);
            let siguePendiente = false;

            if (accion === 'asignarPedido' && response.data?.estado === estadoPrevio) {
                try {
                    const detalleRes = await api.get(`${API}/${id}`);
                    const asignaciones = detalleRes.data?.asignaciones || [];
                    siguePendiente = detalleRes.data?.estado === estadoPrevio && asignaciones.length === 0;
                } catch {
                    siguePendiente = true;
                }
            }

            await loadPedidos(filtroEstado);
            await loadBase();

            if (siguePendiente) {
                const disp2 = await verificarDisponibles();
                setDisponibles(disp2);
                setError(
                    `El pedido sigue pendiente: no hay vehículos o repartidores con capacidad suficiente para el peso del pedido. ` +
                    `Disponibles ahora → Vehículos: ${disp2.vehiculos}, Repartidores: ${disp2.repartidores}. ` +
                    `Revisa y habilita recursos en las secciones Vehículos y Repartidores.`
                );
            }
        } catch (err) {
            const msg = err.response?.data?.message || err.response?.data;
            if (typeof msg === 'string' && msg.includes('pendientes')) {
                setError('Este pedido no está en estado PENDIENTE_ASIGNACION. No puede reasignarse.');
            } else {
                setError(msg || 'No se pudo actualizar el pedido');
            }
        }
    };

    const verDetalle = async (id) => {
        setError('');
        try {
            const response = await api.get(`${API}/${id}`);
            setDetalle(response.data);
        } catch {
            setError('No se pudo cargar el detalle del pedido');
        }
    };

    const renderAcciones = (p) => {
        switch (p.estado) {
            // REGISTRADO nunca ocurre en práctica (el backend lo crea como PENDIENTE_ASIGNACION),
            // pero lo incluimos por si el estado viene inesperadamente.
            case 'REGISTRADO':
                return (
                    <span className="badge badge-inactive" style={{ fontSize: 11 }}>Esperando asignación</span>
                );
            case 'PENDIENTE_ASIGNACION':
                return (
                    <button className="btn btn-ghost" onClick={() => ejecutarAccion(p.pedidoId, 'asignarPedido', p.estado)}>
                        Asignar
                    </button>
                );
            case 'ASIGNADO':
                return (
                    <button className="btn btn-ghost" onClick={() => ejecutarAccion(p.pedidoId, 'pedidoEnRuta', p.estado)}>
                        Marcar en ruta
                    </button>
                );
            case 'EN_RUTA':
                return (
                    <button className="btn btn-ghost" onClick={() => ejecutarAccion(p.pedidoId, 'pedidoEntregado', p.estado)}>
                        Marcar entregado
                    </button>
                );
            default:
                return null;
        }
    };

    return (
        <div className="page pedidos-page">
            <header className="page-header">
                <div>
                    <span className="login-tag">Construmax S.A.C.</span>
                    <h1>Pedidos</h1>
                </div>
                <button className="btn btn-primary" onClick={openCreate}>
                    Nuevo pedido
                </button>
            </header>

            <div className="search-bar">
                <select value={filtroEstado} onChange={(e) => handleFiltro(e.target.value)}>
                    <option value="">Todos los estados</option>
                    {estados.map((e) => (
                        <option key={e} value={e}>{formatOptionLabel(e)}</option>
                    ))}
                </select>
            </div>

            {error && (
                <div className="error-banner">
                    <p className="error-text" style={{ margin: 0, flex: 1 }}>{error}</p>
                    <button
                        className="btn btn-ghost"
                        style={{ padding: '4px 10px', fontSize: 12 }}
                        onClick={() => { setError(''); setDisponibles({ vehiculos: null, repartidores: null }); }}
                    >
                        ✕
                    </button>
                </div>
            )}
            {disponibles.vehiculos !== null && (
                <div className="disponibles-banner">
                    <span>Disponibles ahora:</span>
                    <span className={`disponible-chip ${disponibles.vehiculos === 0 ? 'chip-danger' : 'chip-ok'}`}>
                        🚚 Vehículos: {disponibles.vehiculos}
                    </span>
                    <span className={`disponible-chip ${disponibles.repartidores === 0 ? 'chip-danger' : 'chip-ok'}`}>
                        👤 Repartidores: {disponibles.repartidores}
                    </span>
                    <span style={{ fontSize: 11, color: 'var(--text-soft)' }}>
                        {disponibles.vehiculos === 0 || disponibles.repartidores === 0
                            ? '⚠️ Ve a Vehículos o Repartidores y usa el botón Habilitar'
                            : '✅ Listo para asignar'}
                    </span>
                </div>
            )}

            <div className="card table-wrap">
                {loading ? (
                    <p className="empty-state">Cargando pedidos...</p>
                ) : pedidos.length === 0 ? (
                    <p className="empty-state">No hay pedidos registrados</p>
                ) : (
                    <table>
                        <thead>
                        <tr>
                            <th>Pedido</th>
                            <th>Cliente</th>
                            <th>Fecha</th>
                            <th>Peso (kg)</th>
                            <th>Estado</th>
                            <th></th>
                        </tr>
                        </thead>
                        <tbody>
                        {pedidos.map((p) => (
                            <tr key={p.pedidoId}>
                                <td>#{p.pedidoId}</td>
                                <td>{p.cliente}</td>
                                <td>{new Date(p.fechaPedido).toLocaleString('es-PE')}</td>
                                <td>{p.pesoTotalKg}</td>
                                <td>
                    <span className={`badge ${p.estado === 'ENTREGADO' ? 'badge-active' : 'badge-inactive'}`}>
                      {formatOptionLabel(p.estado)}
                    </span>
                                </td>
                                <td className="row-actions">
                                    <button className="btn btn-ghost btn-detail" onClick={() => verDetalle(p.pedidoId)}>Ver detalle</button>
                                    {renderAcciones(p)}
                                    {p.estado !== 'ENTREGADO' && p.estado !== 'CANCELADO' && (
                                        <button className="btn btn-danger" onClick={() => ejecutarAccion(p.pedidoId, 'cancelarPedido', p.estado)}>
                                            Cancelar
                                        </button>
                                    )}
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
                        <h2>Nuevo pedido</h2>
                        <form className="form-grid" onSubmit={handleSubmit}>
                            <div className="field">
                                <label>Cliente</label>
                                <select
                                    value={form.clienteId}
                                    onChange={(e) => setForm({ ...form, clienteId: e.target.value })}
                                    required
                                >
                                    <option value="" disabled>Selecciona un cliente</option>
                                    {clientes.map((c) => (
                                        <option key={c.id} value={c.id}>{c.nombre}</option>
                                    ))}
                                </select>
                            </div>

                            <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)' }}>
                                Productos
                            </label>

                            {form.detalles.map((d, index) => {
                                const stock = stockDeProducto(d.productoId);
                                const excedeStock = d.productoId && d.cantidad && stock !== null && Number(d.cantidad) > stock;
                                return (
                                    <div key={index}>
                                        <div className="row-actions" style={{ marginBottom: 4 }}>
                                            <select
                                                value={d.productoId}
                                                onChange={(e) => updateDetalleRow(index, 'productoId', e.target.value)}
                                                style={{ flex: 2, padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8 }}
                                                required
                                            >
                                                <option value="" disabled>Producto</option>
                                                {productos.map((p) => (
                                                    <option key={p.id} value={p.id}>
                                                        {p.nombre} — stock: {stockDeProducto(p.id) ?? 'N/D'}
                                                    </option>
                                                ))}
                                            </select>
                                            <input
                                                type="number"
                                                step="0.1"
                                                min="0.1"
                                                placeholder="Cantidad"
                                                value={d.cantidad}
                                                onChange={(e) => updateDetalleRow(index, 'cantidad', e.target.value)}
                                                style={{ flex: 1, padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8 }}
                                                required
                                            />
                                            {form.detalles.length > 1 && (
                                                <button type="button" className="btn btn-danger" onClick={() => removeDetalleRow(index)}>
                                                    Quitar
                                                </button>
                                            )}
                                        </div>
                                        {excedeStock && (
                                            <p className="error-text" style={{ marginTop: 0, marginBottom: 8 }}>
                                                Stock insuficiente: hay {stock} disponible
                                            </p>
                                        )}
                                    </div>
                                );
                            })}

                            <button type="button" className="btn btn-ghost" onClick={addDetalleRow} style={{ marginBottom: 16 }}>
                                + Agregar producto
                            </button>

                            <div className="modal-actions">
                                <button className="btn btn-ghost" type="button" onClick={closeForm}>Cancelar</button>
                                <button className="btn btn-primary" type="submit">Registrar pedido</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {detalle && (
                <div className="modal-overlay" onClick={() => setDetalle(null)}>
                    <div className="modal pedido-detail-modal" onClick={(e) => e.stopPropagation()}>
                        <h2>Pedido #{detalle.pedidoId}</h2>

                        <p className="pedido-detail-meta">
                            {detalle.cliente?.nombre} · {detalle.cliente?.telefono} · {detalle.cliente?.direccion}
                        </p>

                        <p className="pedido-detail-meta pedido-detail-meta-small">
                            {new Date(detalle.fechaPedido).toLocaleString('es-PE')} · Peso total: {detalle.pesoTotalKg} kg
                        </p>

                        <span className={`badge ${detalle.estado === 'ENTREGADO' ? 'badge-active' : 'badge-inactive'}`}>
              {formatOptionLabel(detalle.estado)}
            </span>

                        <h3>Productos</h3>
                        <div className="pedido-detail-table-wrap">
                            <table className="pedido-detail-table">
                                <thead>
                                <tr>
                                    <th>Producto</th>
                                    <th>Cant.</th>
                                    <th>Peso unit.</th>
                                    <th>Peso subtotal</th>
                                </tr>
                                </thead>
                                <tbody>
                                {detalle.detalles?.map((d) => (
                                    <tr key={d.productoId}>
                                        <td>{d.nombreProducto}</td>
                                        <td>{d.cantidad}</td>
                                        <td>{d.pesoUnitarioKg} kg</td>
                                        <td>{d.pesoSubtotalKg} kg</td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        </div>

                        <h3>Asignación</h3>
                        {detalle.asignaciones?.length > 0 ? (
                            <div className="pedido-detail-table-wrap">
                                <table className="pedido-detail-table">
                                    <thead>
                                    <tr>
                                        <th>Vehículo</th>
                                        <th>Repartidor</th>
                                        <th>Peso asignado</th>
                                        <th>Estado</th>
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {detalle.asignaciones.map((a) => (
                                        <tr key={`${a.vehiculoId}-${a.repartidorId}`}>
                                            <td>{a.placa} ({formatOptionLabel(a.tipoVehiculo)})</td>
                                            <td>{a.nombreRepartidor}</td>
                                            <td>{a.pesoAsignadoKg} kg</td>
                                            <td>{formatOptionLabel(a.estado)}</td>
                                        </tr>
                                    ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <p className="empty-state" style={{ padding: '16px 0' }}>
                                Este pedido aún no tiene vehículo ni repartidor asignado
                            </p>
                        )}

                        <div className="modal-actions">
                            <button className="btn btn-ghost" type="button" onClick={() => setDetalle(null)}>Cerrar</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}