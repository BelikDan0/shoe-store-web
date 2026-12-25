import { useEffect, useState } from 'react'
import './ProductCard.css'
import placeholder from '../assets/picture.png'

export default function ProductCard({
  product,
  isAdmin,
  showBuy,
  onEdit,
  onDelete,
  onBuy,
}) {
  const {
    category,
    name,
    description,
    producer,
    supplier,
    price,
    value,
    amount,
    image,
    discount,
  } = product

  const [imgFailed, setImgFailed] = useState(false)

  // В БД имена файлов имеют расширение .jpg, а в src/static/images лежат .png
  const normalizedImage = image ? image.replace(/\.(jpe?g|webp)$/i, '.png') : null
  const imageUrl = normalizedImage ? `/api/images/${normalizedImage}` : null
  const src = !imageUrl || imgFailed ? placeholder : imageUrl

  useEffect(() => {
    setImgFailed(false)
  }, [imageUrl])

  const numPrice = Number(price)
  const numDiscount = Number(discount)
  const numAmount = Number(amount)
  const bigDiscount = numDiscount > 15
  const outOfStock = numAmount === 0
  const hasDiscount = numDiscount > 0
  const finalPrice = hasDiscount ? numPrice * (1 - numDiscount / 100) : numPrice

  let cardClass = 'product-card'
  if (outOfStock) cardClass += ' product-card-out-of-stock'
  else if (bigDiscount) cardClass += ' product-card-big-discount'

  return (
    <div className={cardClass}>
      <div className="product-card-photo">
        <img
          src={src}
          alt={name}
          className="product-card-image"
          onError={() => setImgFailed(true)}
        />
      </div>

      <div className="product-card-info">
        <p className="product-card-title">
          {category} | {name}
        </p>
        <p>Описание товара: {description}</p>
        <p>Производитель: {producer}</p>
        <p>Поставщик: {supplier}</p>
        <p>
          Цена:{' '}
          {hasDiscount ? (
            <>
              <span className="product-card-old-price">{numPrice.toFixed(2)} ₽</span>{' '}
              <span className="product-card-new-price">{finalPrice.toFixed(2)} ₽</span>
            </>
          ) : (
            <span>{numPrice.toFixed(2)} ₽</span>
          )}
        </p>
        <p>Единица измерения: {value}</p>
        <p>Количество на складе: {numAmount}</p>
      </div>

      <div className="product-card-discount">
        <p>Действующая скидка</p>
        <p className="product-card-discount-value">{numDiscount}%</p>

        {isAdmin && (
          <div className="product-card-actions">
            <button type="button" className="btn-card-edit" onClick={() => onEdit(product)}>
              Изменить
            </button>
            <button type="button" className="btn-card-delete" onClick={() => onDelete(product)}>
              Удалить
            </button>
          </div>
        )}

        {showBuy && (
          <div className="product-card-actions">
            <button
              type="button"
              className="btn-card-buy"
              disabled={outOfStock}
              onClick={() => onBuy(product)}
            >
              {outOfStock ? 'Нет в наличии' : 'Купить'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
