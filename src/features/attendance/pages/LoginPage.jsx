import { useNavigate } from 'react-router-dom';
import { demoAccounts } from '../../../data/mockData';
import { Card, Feature, Field } from '../ui';

export function LoginPage({ login, loginError, onChange, onSubmit, onDemoPick }) {
  const navigate = useNavigate();

  const handleSubmit = async (event) => {
    event.preventDefault();
    const ok = onSubmit();
    if (ok) {
      navigate('/app/dashboard', { replace: true });
    }
  };

  return (
    <div className="auth-layout">
      <section className="auth-hero">
        <p className="eyebrow">Prototipo funcional</p>
        <h1>Control de asistencia estudiantil</h1>
        <p className="hero-copy">
          Login, roles, asistencia diaria, historial y reportes con una interfaz limpia y datos simulados.
        </p>

        <div className="feature-list">
          <Feature title="Administrador" text="Gestiona usuarios, cursos y edita cualquier asistencia." />
          <Feature title="Profesor" text="Registra asistencia y consulta el historial de sus cursos." />
          <Feature title="Estudiante" text="Revisa su historial y porcentaje de asistencia." />
        </div>

        <div className="demo-grid">
          {demoAccounts.map((account) => (
            <button
              key={account.email}
              type="button"
              className="demo-card"
              onClick={() => onDemoPick({ email: account.email, password: account.password })}
            >
              <span className="badge badge-primary">{account.label}</span>
              <strong>{account.email}</strong>
              <small>{account.password}</small>
            </button>
          ))}
        </div>
      </section>

      <section className="auth-card">
        <Card title="Iniciar sesión" subtitle="Usa las credenciales demo para navegar">
          <form className="stack" onSubmit={handleSubmit}>
            <Field
              label="Correo"
              type="email"
              value={login.email}
              onChange={(value) => onChange((previous) => ({ ...previous, email: value }))}
            />
            <Field
              label="Contraseña"
              type="password"
              value={login.password}
              onChange={(value) => onChange((previous) => ({ ...previous, password: value }))}
            />

            {loginError && <p className="error-note">{loginError}</p>}

            <button type="submit" className="button button-primary">
              Entrar
            </button>
          </form>
        </Card>
      </section>
    </div>
  );
}
