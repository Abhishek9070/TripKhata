import { useState } from 'react'
import FormDialog from '../../components/shared/FormDialog'
import { avatarColors, formatMoney, getInitials } from '../../lib/formatters'
import { mediaUrl } from '../../lib/api'

export default function ExpenseDialog({ trip, expense, onClose, onSubmit, busy }) {
  const [photoUrl, setPhotoUrl] = useState(expense?.imageUrl || '')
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
  const [unitPrice, setUnitPrice] = useState(expense?.unitPrice ?? '')
  const totalPortions = Object.values(quantities).reduce((sum, value) => sum + Number(value || 0), 0)

  function captureLocation() {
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
      submitDisabled={!totalPortions}
    >
      <div className="form-pair">
        <label>Food or drink<input name="title" placeholder="e.g. Extra kachori" defaultValue={expense?.title || ''} required maxLength="100" autoFocus /></label>
        <label>Price per portion<input name="unitPrice" type="number" placeholder="0.00" value={unitPrice} onChange={(event) => setUnitPrice(event.target.value)} required min="0.01" step="0.01" /></label>
      </div>
      <fieldset className="portion-field">
        <legend>WHO HAD SOME? <span>Tap + for extra portions</span></legend>
        {trip.members.map((member, index) => (
          <div className="portion-row" key={member.id}>
            <span className="avatar" style={{ backgroundColor: avatarColors[index % avatarColors.length] }}>{getInitials(member.name)}</span>
            <strong>{member.name}</strong>
            <div className="quantity-control">
              <button type="button" aria-label={`Remove one portion for ${member.name}`} onClick={() => setQuantities((current) => ({ ...current, [member.id]: Math.max(0, current[member.id] - 1) }))}>−</button>
              <span>{quantities[member.id]}</span>
              <button type="button" aria-label={`Add one portion for ${member.name}`} onClick={() => setQuantities((current) => ({ ...current, [member.id]: current[member.id] + 1 }))}>＋</button>
            </div>
          </div>
        ))}
      </fieldset>
      {!totalPortions && <p className="form-error">Add at least one portion to continue.</p>}
      {trip.members.map((member) => <input key={member.id} type="hidden" name={`member-${member.id}`} value={quantities[member.id]} />)}
      <div className="photo-location-row">
        <label className="photo-upload">
          {photoUrl ? <img src={mediaUrl(photoUrl)} alt="Selected food" /> : <span className="camera-icon">▧</span>}
          <span>{photoUrl ? 'Change food photo' : 'Add a food photo'}<small>JPG, PNG, WEBP or GIF · max 5 MB</small></span>
          <input
            name="photo"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            capture="environment"
            required={!expense && !photoUrl}
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) setPhotoUrl(URL.createObjectURL(file))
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
        <strong>{formatMoney(Number(unitPrice || 0) * totalPortions)}</strong>
      </div>
    </FormDialog>
  )
}
