import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Clientes from './pages/Clientes';
import Productos from './pages/Productos';
import Vehiculos from './pages/Vehiculos';
import Repartidores from './pages/Repartidores';
import Inventario from './pages/Inventario';
import Pedidos from './pages/Pedidos';
import ProtectedRoute from './components/ProtectedRoute';
import './Styles.css';

export default function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Login />} />
                <Route
                    path="/dashboard"
                    element={
                        <ProtectedRoute>
                            <Dashboard />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/clientes"
                    element={
                        <ProtectedRoute>
                            <Clientes />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/productos"
                    element={
                        <ProtectedRoute>
                            <Productos />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/vehiculos"
                    element={
                        <ProtectedRoute>
                            <Vehiculos />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/repartidores"
                    element={
                        <ProtectedRoute>
                            <Repartidores />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/inventario"
                    element={
                        <ProtectedRoute>
                            <Inventario />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/pedidos"
                    element={
                        <ProtectedRoute>
                            <Pedidos />
                        </ProtectedRoute>
                    }
                />
            </Routes>
        </BrowserRouter>
    );
}
