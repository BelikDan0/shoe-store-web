import { useState } from 'react'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'
import './Login.css'

function Login() {
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await axios.post('/api/auth/', { login, password })
      localStorage.setItem('token', res.data.token)
      localStorage.setItem('user', JSON.stringify(res.data))
      navigate('/products')
    } catch (err) {
      setError(err.response?.data?.detail || 'Неверный логин или пароль.')
    } finally {
      setLoading(false)
    }
  }

  const handleGuest = () => {
    localStorage.removeItem('token')
    localStorage.setItem(
      'user',
      JSON.stringify({
        surname: 'Гость',
        name: '',
        patronymic: '',
        role: 'Гость',
      }),
    )
    navigate('/products')
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <h2 className="login-title">Обувной магазин</h2>
        <p className="login-subtitle">Вход в систему</p>

        <form onSubmit={handleSubmit} className="login-form">
          <div className="login-field">
            <label htmlFor="login-input">Логин</label>
            <input
              id="login-input"
              type="text"
              placeholder="name@example.ru"
              required
              value={login}
              onChange={(e) => setLogin(e.target.value)}
            />
          </div>

          <div className="login-field">
            <label htmlFor="password-input">Пароль</label>
            <input
              id="password-input"
              type="password"
              placeholder="Введите пароль"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && <div className="login-error">{error}</div>}

          <button type="submit" disabled={loading} className="login-submit">
            {loading ? 'Вход...' : 'Войти'}
          </button>

          <button type="button" onClick={handleGuest} className="login-guest">
            Войти как гость
          </button>
        </form>
      </div>
    </div>
  )
}

export default Login
