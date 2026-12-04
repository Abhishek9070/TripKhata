import { useRef, useState } from 'react'
import FormDialog from '../../components/shared/FormDialog'
import { avatarColors, formatMoney, getInitials } from '../../lib/formatters'
import { mediaUrl } from '../../lib/api'

export default function ExpenseDialog({ trip, expense, locationPermission, onClose, onSubmit, busy }) {
  const [photoUrl, setPhotoUrl] = useState(expense?.imageUrl || '')
  const cameraInputRef = useRef(null)
  const uploadInputRef = useRef(null)
  const [location, setLocation] = useState(expense?.latitude != null
    ? { latitude: expense.latitude, longitude: expense.longitude }
    : null)
  const [locationMessage, setLocationMessage] = useState('')
  const [locationBusy, setLocationBusy] = useState(false)
  const [quantities, setQuantities] = useState(() => Object.fromEntries(
    trip.members.map((member) => [
      member.id,
      expense?.shares.find((share) => share.memberId === member.id)?.quantity
        || (member.id === trip.members[0]?.id && !expense ? 1 : 0),
    ]),
  ))
  const [extraPrices, setExtraPrices] = useState(() => Object.fromEntries(
    trip.members.map((member) => {
      const share = expense?.shares.find((item) => item.memberId === member.id)
      const legacyPrice = share?.quantity > 1 ? expense?.extraUnitPrice : null
      return [member.id, share?.extraUnitPrice ?? legacyPrice ?? '']
    }),
  ))
  const [unitPrice, setUnitPrice] = useState(expense?.unitPrice ?? '')
  const totalPortions = Object.values(quantities).reduce((sum, value) => sum + Number(value || 0), 0)
  const regularPrice = Number(unitPrice || 0)
  const invalidExtraPrice = trip.members.some((member) => {
    const rawPrice = extraPrices[member.id]
    if (rawPrice === '' || rawPrice == null) return false
    const price = Number(rawPrice)
    return !Number.isFinite(price) || price <= 0 || price > regularPrice
  })
  function getMemberAmount(memberId) {
    const quantity = quantities[memberId]
    if (quantity <= 0) return 0
    const enteredExtraPrice = Number(extraPrices[memberId])
    const extraPrice = Number.isFinite(enteredExtraPrice) && enteredExtraPrice > 0
      ? enteredExtraPrice
      : regularPrice
    return regularPrice + (quantity - 1) * extraPrice
  }
  const totalAmount = trip.members.reduce((total, member) => total + getMemberAmount(member.id), 0)

  function captureLocation() {
    if (locationPermission !== 'granted') {
      const message = locationPermission === 'denied'
        ? 'Enable location in browser settings, then sign in again.'
        : locationPermission === 'requesting'
          ? 'Please respond to the location prompt from sign-in first.'
          : locationPermission === 'unavailable'
            ? 'Location is not supported in this browser.'
            : 'Sign out and sign in again to allow location access.'
      setLocationMessage(message)
      return
    }
    if (!navigator.geolocation) {
      setLocationMessage('Location is not supported on this device.')
      return
    }

    setLocationBusy(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({ latitude: position.coords.latitude, longitude: position.coords.longitude })
        setLocationMessage('Location added to this bite.')
        setLocationBusy(false)
      },
      () => {
        setLocationMessage('Could not get location. Check your browser permission and try again.')
        setLocationBusy(false)
      },
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  return (
    <FormDialog
      title={expense ? 'Edit this bite' : 'What did you enjoy?'}
      close={onClose}
      onSubmit={(event) => onSubmit(event, expense)}
      busy={busy}
      submitLabel={expense ? 'Save changes' : 'Add to the khata'}
      submitDisabled={!totalPortions || invalidExtraPrice || (!expense && !photoUrl)}
    >
      <div className="form-pair">
        <label>Food or drink<input name="title" placeholder="e.g. Extra kachori" defaultValue={expense?.title || ''} required maxLength="100" autoFocus /></label>
        <label>Regular portion price<input name="unitPrice" type="number" placeholder="0.00" value={unitPrice} onChange={(event) => setUnitPrice(event.target.value)} required min="0.01" step="0.01" /></label>
      </div>
      <fieldset className="portion-field">
        <legend>WHO HAD SOME? <span>ENTER AN EXTRA PRICE FOR EACH PERSON</span></legend>
        {trip.members.map((member, index) => (
          <div className="portion-row" key={member.id}>
            <span className="avatar" style={{ backgroundColor: avatarColors[index % avatarColors.length] }}>{getInitials(member.name)}</span>
            <strong>{member.name}</strong>
            <input
              className="portion-extra-price"
              name={`member-extra-${member.id}`}
              type="number"
              aria-label={`Price per extra portion for ${member.name}`}
              placeholder="extra ₹"
              value={extraPrices[member.id]}
              onChange={(event) => setExtraPrices((current) => ({ ...current, [member.id]: event.target.value }))}
              min="0.01"
              max={regularPrice || undefined}
              step="0.01"
            />
            <small className="portion-charge">{formatMoney(getMemberAmount(member.id))}</small>
            <div className="quantity-control">
              <button type="button" aria-label={`Remove one portion for ${member.name}`} onClick={() => setQuantities((current) => ({ ...current, [member.id]: Math.max(0, current[member.id] - 1) }))}>−</button>
              <span>{quantities[member.id]}</span>
              <button type="button" aria-label={`Add one portion for ${member.name}`} onClick={() => setQuantities((current) => ({ ...current, [member.id]: current[member.id] + 1 }))}>＋</button>
            </div>
          </div>
        ))}
      </fieldset>
      {!totalPortions && <p className="form-error">Add at least one portion to continue.</p>}
      {invalidExtraPrice && <p className="form-error">Extra portions must cost no more than a regular portion.</p>}
      {!expense && !photoUrl && <p className="form-error">Take a photo or choose one to continue.</p>}
      {trip.members.map((member) => <input key={member.id} type="hidden" name={`member-${member.id}`} value={quantities[member.id]} />)}
      <div className="photo-location-row">
        <label className="photo-upload">
          {photoUrl ? <img src={mediaUrl(photoUrl)} alt="Selected food" /> : <span className="camera-icon">▧</span>}
          <span>Take a photo<small>Open your camera · max 5 MB</small></span>
          <input
            ref={cameraInputRef}
            name="cameraPhoto"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            capture="environment"
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (!file) return
              setPhotoUrl(URL.createObjectURL(file))
              if (uploadInputRef.current) uploadInputRef.current.value = ''
            }}
          />
        </label>
        <label className="photo-upload">
          {photoUrl ? <img src={mediaUrl(photoUrl)} alt="Selected food" /> : <span className="camera-icon">▧</span>}
          <span>Choose a photo<small>From this device · max 5 MB</small></span>
          <input
            ref={uploadInputRef}
            name="uploadedPhoto"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (!file) return
              setPhotoUrl(URL.createObjectURL(file))
              if (cameraInputRef.current) cameraInputRef.current.value = ''
            }}
          />
        </label>
        <button type="button" className={`location-button ${location ? 'has-location' : ''}`} onClick={captureLocation} disabled={locationBusy}>
          <span className="location-symbol">{location ? '⌖' : '◎'}</span>
          <span className="location-copy"><strong>{locationBusy ? 'Getting location…' : location ? 'Location added' : 'Add location'}</strong><small>{locationMessage || (location ? 'Geo-tag saved' : 'Optional geo-tag')}</small></span>
        </button>
      </div>
      <input type="hidden" name="latitude" value={location?.latitude ?? ''} />
      <input type="hidden" name="longitude" value={location?.longitude ?? ''} />
      <div className="expense-total-line">
        <span>Shared total <small>({totalPortions} portions)</small></span>
        <strong>{formatMoney(totalAmount)}</strong>
      </div>
    </FormDialog>
  )
}
