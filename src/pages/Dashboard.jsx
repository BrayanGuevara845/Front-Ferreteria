import { useNavigate, Link } from 'react-router-dom';

const modules = [
    { to: '/clientes', label: 'Clientes', desc: 'Registro y administración de clientes' },
    { to: '/productos', label: 'Productos', desc: 'Catálogo de materiales de construcción' },
    { to: '/inventario', label: 'Inventario', desc: 'Control de stock en almacén' },
    { to: '/repartidores', label: 'Repartidores', desc: 'Conductores asignados a despachos' },
    { to: '/vehiculos', label: 'Vehículos', desc: 'Flota de transporte disponible' },
    { to: '/pedidos', label: 'Pedidos', desc: 'Órdenes registradas por los clientes' },
];

export default function Dashboard() {
    const navigate = useNavigate();

    const handleLogout = () => {
        localStorage.removeItem('token');
        navigate('/');
    };

    return (
        <div className="page dashboard-page">
            <header className="page-header">
                <div>
                    <span className="login-tag">Construmax S.A.C.</span>
                    <h1>Panel principal</h1>
                </div>
                <button className="btn btn-danger" onClick={handleLogout}>
                    Cerrar sesión
                </button>
            </header>

            <div className="module-grid">
                {modules.map((m) => (
                    <Link key={m.to} to={m.to} className="module-card">
                        <h3>{m.label}</h3>
                        <p>{m.desc}</p>
                    </Link>
                ))}
            </div>
        </div>
    );
}