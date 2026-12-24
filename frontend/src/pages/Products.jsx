import { useEffect, useState } from 'react'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'
import ProductCard from '../components/ProductCard.jsx'

function Products() {
  const [products, setProducts] = useState([])
  const [sort, setSort] = useState('name_asc')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const userRaw = localStorage.getItem('user')
  const user = userRaw ? JSON.parse(userRaw) : null
  const fullName = user
    ? [user.surname, user.name, user.patronymic].filter(Boolean).join(' ')
    : 'Гость'
  const role = user?.role || 'Гость'
  const canSort = role === 'Администратор' || role === 'Менеджер'

  const [field, order] = sort.split('_')

  useEffect(() => {
    axios
      .get('/api/products/', { params: { field, order } })
      .then((res) => setProducts(res.data))
      .catch(() => setError('Не удалось загрузить список товаров.'))
  }, [field, order])

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    navigate('/')
  }

  return (
    <div style={{ maxWidth: 1000, margin: '0 auto', padding: '20px 24px' }}>
      <header
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingBottom: 12,
          marginBottom: 16,
          borderBottom: '1px solid #d5d5d5',
        }}
      >
        <h2 style={{ fontSize: 22 }}>Каталог товаров</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 14 }}>
          <span>
            {fullName} ({role})
          </span>
          <button type="button" onClick={handleLogout}>
            Выйти
          </button>
        </div>
      </header>

      {canSort && (
        <div style={{ marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
          <label htmlFor="sort-select">Сортировка:</label>
          <select id="sort-select" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="name_asc">Название (А–Я)</option>
            <option value="name_desc">Название (Я–А)</option>
            <option value="price_asc">Цена по возрастанию</option>
            <option value="price_desc">Цена по убыванию</option>
          </select>
        </div>
      )}

      {error && (
        <div
          style={{
            color: '#c62828',
            backgroundColor: '#fdecea',
            border: '1px solid #f5c2c0',
            borderRadius: 6,
            padding: '8px 12px',
            marginBottom: 12,
          }}
        >
          {error}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {products.map((p) => (
          <ProductCard key={p.article} product={p} />
        ))}
      </div>
    </div>
  )
}

export default Products
