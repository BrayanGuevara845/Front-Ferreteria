import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/apiConfig';

const API = 'http://localhost:8082';

export default function Login() {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            const response = await api.post(`${API}/auth/token`, { username, password });
            const token = typeof response.data === 'string' ? response.data : response.data.token;
            localStorage.setItem('token', token);
            navigate('/dashboard');
        } catch {
            setError('Credenciales incorrectas o servidor caído');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-page">
            <form className="login-card" onSubmit={handleSubmit}>
                <span className="login-tag">Construmax S.A.C.</span>
                <h1>Iniciar sesión</h1>
                <p className="login-subtitle">Panel logístico y de distribución</p>

                <div className="field">
                    <label>Usuario</label>
                    <input
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        autoFocus
                        required
                    />
                </div>

                <div className="field">
                    <label>Contraseña</label>
                    <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />
                </div>

                {error && <p className="error-text">{error}</p>}

                <button className="btn btn-primary btn-full" type="submit" disabled={loading}>
                    {loading ? 'Ingresando...' : 'Ingresar'}
                </button>
            </form>
        </div>
    );
}