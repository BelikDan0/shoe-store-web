import { useCallback, useEffect, useState } from 'react'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'
import ProductCard from '../components/ProductCard.jsx'
import './Products.css'

const EMPTY_FORM = {
  article: '',
  name: '',
  category_id: 1,
  producer_id: 1,
  supplier_id: 1,
  unit_id: 1,
  price: '',
  discount: 0,
  amount: 1,
  description: '',
  image: '',
}

function Products() {
  const [products, setProducts] = useState([])
  const [lookups, setLookups] = useState({
    categories: [],
    producers: [],
    suppliers: [],
    units: [],
    delivery_points: [],
  })
  const [sort, setSort] = useState('name_asc')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Модалка CRUD для администратора
  const [formOpen, setFormOpen] = useState(false)
  const [editingArticle, setEditingArticle] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  // Модалка быстрой покупки для обычных пользователей
  const [buyProduct, setBuyProduct] = useState(null)
  const [buyAmount, setBuyAmount] = useState(1)
  const [buyDpId, setBuyDpId] = useState(1)
  const [buyError, setBuyError] = useState('')
  const [buying, setBuying] = useState(false)

  const navigate = useNavigate()

  const userRaw = localStorage.getItem('user')
  const user = userRaw ? JSON.parse(userRaw) : null
  const token = localStorage.getItem('token')
  const fullName = user
    ? [user.surname, user.name, user.patronymic].filter(Boolean).join(' ')
    : 'Гость'
  const role = user?.role || 'Гость'

  const isAdmin = role === 'Администратор'
  const canSort = isAdmin || role === 'Менеджер'
  const showBuy = !isAdmin && role !== 'Менеджер'

  const [field, order] = sort.split('_')

  const authHeaders = token ? { Authorization: `Bearer ${token}` } : {}

  const loadProducts = useCallback(() => {
    axios
      .get('/api/products/', { params: { field, order } })
      .then((res) => setProducts(res.data))
      .catch(() => setError('Не удалось загрузить список товаров.'))
  }, [field, order])

  useEffect(() => {
    loadProducts()
  }, [loadProducts])

  useEffect(() => {
    axios
      .get('/api/products/lookups')
      .then((res) => {
        setLookups(res.data)
        if (res.data.delivery_points?.length) {
          setBuyDpId(res.data.delivery_points[0].id)
        }
      })
      .catch(() => {})
  }, [])

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    navigate('/')
  }

  // --- CRUD Администратора ---
  const openCreateModal = () => {
    setError('')
    setSuccess('')
    setFormError('')
    setEditingArticle(null)
    setForm({
      ...EMPTY_FORM,
      category_id: lookups.categories[0]?.id || 1,
      producer_id: lookups.producers[0]?.id || 1,
      supplier_id: lookups.suppliers[0]?.id || 1,
      unit_id: lookups.units[0]?.id || 1,
    })
    setFormOpen(true)
  }

  const openEditModal = (product) => {
    setError('')
    setSuccess('')
    setFormError('')
    setEditingArticle(product.article)
    setForm({
      article: product.article,
      name: product.name,
      category_id: product.category_id,
      producer_id: product.producer_id,
      supplier_id: product.supplier_id,
      unit_id: product.unit_id,
      price: String(product.price),
      discount: Number(product.discount),
      amount: Number(product.amount),
      description: product.description,
      image: product.image || '',
    })
    setFormOpen(true)
  }

  const handleFormSubmit = async (e) => {
    e.preventDefault()
    setFormError('')
    setSaving(true)
    const payload = {
      article: form.article.trim(),
      name: form.name.trim(),
      category_id: Number(form.category_id),
      producer_id: Number(form.producer_id),
      supplier_id: Number(form.supplier_id),
      unit_id: Number(form.unit_id),
      price: Number(form.price),
      discount: Number(form.discount),
      amount: Number(form.amount),
      description: form.description.trim(),
      image: form.image.trim() || null,
    }

    try {
      if (editingArticle) {
        await axios.put(`/api/products/${encodeURIComponent(editingArticle)}`, payload, {
          headers: authHeaders,
        })
        setSuccess(`Товар «${payload.name}» (${editingArticle}) обновлён.`)
      } else {
        await axios.post('/api/products/', payload, { headers: authHeaders })
        setSuccess(`Товар «${payload.name}» (${payload.article}) добавлен.`)
      }
      setFormOpen(false)
      loadProducts()
    } catch (err) {
      setFormError(err.response?.data?.detail || 'Не удалось сохранить товар.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (product) => {
    setError('')
    setSuccess('')
    const confirmed = window.confirm(`Удалить товар «${product.name}» (${product.article})?`)
    if (!confirmed) return
    try {
      await axios.delete(`/api/products/${encodeURIComponent(product.article)}`, {
        headers: authHeaders,
      })
      setSuccess(`Товар «${product.name}» удалён.`)
      loadProducts()
    } catch (err) {
      setError(err.response?.data?.detail || 'Не удалось удалить товар.')
    }
  }

  // --- Быстрая покупка для обычных пользователей ---
  const openBuyModal = (product) => {
    setError('')
    setSuccess('')
    if (!token) {
      setError('Для оформления покупки необходимо войти в аккаунт.')
      return
    }
    setBuyError('')
    setBuyProduct(product)
    setBuyAmount(1)
  }

  const handleQuickBuy = async (e) => {
    e.preventDefault()
    if (!buyProduct) return
    setBuyError('')
    setBuying(true)
    try {
      const res = await axios.post(
        '/api/orders/quick-buy',
        {
          article: buyProduct.article,
          amount: Number(buyAmount),
          dp_id: Number(buyDpId),
        },
        { headers: authHeaders },
      )
      setSuccess(
        `${res.data.message} Код получения: ${res.data.code}, сумма: ${res.data.total_price.toFixed(2)} ₽, доставка до ${res.data.delivery_date}.`,
      )
      setBuyProduct(null)
      loadProducts()
    } catch (err) {
      setBuyError(err.response?.data?.detail || 'Не удалось оформить заказ.')
    } finally {
      setBuying(false)
    }
  }

  const buyUnitPrice = buyProduct
    ? Number(buyProduct.price) * (1 - Number(buyProduct.discount) / 100)
    : 0

  return (
    <div className="products-page">
      <header className="products-header">
        <h2>Каталог товаров</h2>
        <div className="products-user">
          <span>
            {fullName} ({role})
          </span>
          <button type="button" onClick={handleLogout}>
            Выйти
          </button>
        </div>
      </header>

      {(canSort || isAdmin) && (
        <div className="products-toolbar">
          {canSort && (
            <div className="products-sort">
              <label htmlFor="sort-select">Сортировка:</label>
              <select id="sort-select" value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="name_asc">Название (А–Я)</option>
                <option value="name_desc">Название (Я–А)</option>
                <option value="price_asc">Цена по возрастанию</option>
                <option value="price_desc">Цена по убыванию</option>
                <option value="amount_asc">Остаток по возрастанию</option>
                <option value="amount_desc">Остаток по убыванию</option>
              </select>
            </div>
          )}

          {isAdmin && (
            <button type="button" className="btn-primary" onClick={openCreateModal}>
              + Добавить товар
            </button>
          )}
        </div>
      )}

      {error && <div className="banner-error">{error}</div>}
      {success && <div className="banner-success">{success}</div>}

      <div className="products-list">
        {products.map((p) => (
          <ProductCard
            key={p.article}
            product={p}
            isAdmin={isAdmin}
            showBuy={showBuy}
            onEdit={openEditModal}
            onDelete={handleDelete}
            onBuy={openBuyModal}
          />
        ))}
      </div>

      {/* Модальное окно добавления / редактирования товара (Администратор) */}
      {formOpen && (
        <div className="modal-backdrop" onClick={() => !saving && setFormOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h3>{editingArticle ? `Редактирование товара (${editingArticle})` : 'Добавить товар'}</h3>
            <form onSubmit={handleFormSubmit} className="modal-form">
              <div className="modal-grid">
                <div className="modal-field">
                  <label>Артикул</label>
                  <input
                    type="text"
                    required
                    disabled={Boolean(editingArticle)}
                    value={form.article}
                    onChange={(e) => setForm({ ...form, article: e.target.value })}
                    placeholder="Например, Z999X1"
                  />
                </div>
                <div className="modal-field">
                  <label>Название</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Кроссовки"
                  />
                </div>
              </div>

              <div className="modal-grid">
                <div className="modal-field">
                  <label>Категория</label>
                  <select
                    value={form.category_id}
                    onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                  >
                    {lookups.categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="modal-field">
                  <label>Производитель</label>
                  <select
                    value={form.producer_id}
                    onChange={(e) => setForm({ ...form, producer_id: e.target.value })}
                  >
                    {lookups.producers.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="modal-grid">
                <div className="modal-field">
                  <label>Поставщик</label>
                  <select
                    value={form.supplier_id}
                    onChange={(e) => setForm({ ...form, supplier_id: e.target.value })}
                  >
                    {lookups.suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="modal-field">
                  <label>Единица измерения</label>
                  <select
                    value={form.unit_id}
                    onChange={(e) => setForm({ ...form, unit_id: e.target.value })}
                  >
                    {lookups.units.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.value}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="modal-grid">
                <div className="modal-field">
                  <label>Цена (₽)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                  />
                </div>
                <div className="modal-field">
                  <label>Скидка (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    required
                    value={form.discount}
                    onChange={(e) => setForm({ ...form, discount: e.target.value })}
                  />
                </div>
              </div>

              <div className="modal-grid">
                <div className="modal-field">
                  <label>Количество на складе</label>
                  <input
                    type="number"
                    min="0"
                    max="255"
                    required
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  />
                </div>
                <div className="modal-field">
                  <label>Файл фото (необязательно)</label>
                  <input
                    type="text"
                    value={form.image}
                    onChange={(e) => setForm({ ...form, image: e.target.value })}
                    placeholder="101.png"
                  />
                </div>
              </div>

              <div className="modal-field">
                <label>Описание</label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Кроссовки мужские, размер 42"
                />
              </div>

              {formError && <div className="banner-error">{formError}</div>}

              <div className="modal-actions">
                <button type="button" onClick={() => setFormOpen(false)} disabled={saving}>
                  Отмена
                </button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? 'Сохранение...' : 'Сохранить'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Модальное окно быстрой покупки (Обычный пользователь) */}
      {buyProduct && (
        <div className="modal-backdrop" onClick={() => !buying && setBuyProduct(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h3>Быстрая покупка</h3>
            <form onSubmit={handleQuickBuy} className="modal-form">
              <div className="buy-summary">
                <strong>
                  {buyProduct.category} | {buyProduct.name}
                </strong>
                <div>{buyProduct.description}</div>
                <div>
                  Цена за {buyProduct.value}: <strong>{buyUnitPrice.toFixed(2)} ₽</strong> (на складе:{' '}
                  {buyProduct.amount})
                </div>
              </div>

              <div className="modal-field">
                <label>Количество</label>
                <input
                  type="number"
                  min="1"
                  max={buyProduct.amount}
                  required
                  value={buyAmount}
                  onChange={(e) => setBuyAmount(e.target.value)}
                />
              </div>

              <div className="modal-field">
                <label>Пункт выдачи</label>
                <select value={buyDpId} onChange={(e) => setBuyDpId(e.target.value)}>
                  {lookups.delivery_points.map((dp) => (
                    <option key={dp.id} value={dp.id}>
                      {dp.address}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ fontSize: 15 }}>
                Итого: <strong>{(buyUnitPrice * Number(buyAmount || 1)).toFixed(2)} ₽</strong>
              </div>

              {buyError && <div className="banner-error">{buyError}</div>}

              <div className="modal-actions">
                <button type="button" onClick={() => setBuyProduct(null)} disabled={buying}>
                  Отмена
                </button>
                <button type="submit" className="btn-primary" disabled={buying}>
                  {buying ? 'Оформление...' : 'Подтвердить покупку'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default Products
