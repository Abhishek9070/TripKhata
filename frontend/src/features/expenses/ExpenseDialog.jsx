import { useEffect, useRef, useState } from 'react'
import FormDialog from '../../components/shared/FormDialog'
import { avatarColors, formatMoney, getInitials } from '../../lib/formatters'
import { mediaUrl } from '../../lib/api'

export default function ExpenseDialog({ trip, expense, locationPermission, onClose, onSubmit, busy }) {
  const [photoUrl, setPhotoUrl] = useState(expense?.imageUrl ? mediaUrl(expense.imageUrl) : '')
  const [selectedPhoto, setSelectedPhoto] = useState(null)
  const galleryInputRef = useRef(null)
  const previewObjectUrlRef = useRef(null)
  const videoRef = useRef(null)
  const cameraStreamRef = useRef(null)
  const cameraRequestRef = useRef(0)
  const [cameraOpen, setCameraOpen] = useState(false)
  const [cameraReady, setCameraReady] = useState(false)
  const [cameraMessage, setCameraMessage] = useState('')
  const hasSavedLocation = expense?.latitude != null
  const [location, setLocation] = useState(hasSavedLocation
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

  function stopCamera() {
    cameraRequestRef.current += 1
    cameraStreamRef.current?.getTracks().forEach((track) => track.stop())
    cameraStreamRef.current = null
  }

  useEffect(() => () => {
    stopCamera()
    if (previewObjectUrlRef.current) URL.revokeObjectURL(previewObjectUrlRef.current)
  }, [])

  useEffect(() => {
    if (hasSavedLocation) return undefined
    let active = true
    if (locationPermission !== 'granted') {
      setLocationMessage(locationPermission === 'denied'
        ? 'Location is off. This expense can still be saved.'
        : 'Location access was requested at sign-in.')
      return () => { active = false }
    }
    if (!navigator.geolocation) {
      setLocationMessage('Location is not supported. This expense can still be saved.')
      return () => { active = false }
    }

    setLocationBusy(true)
    setLocationMessage('')
    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (!active) return
        setLocation({ latitude: position.coords.latitude, longitude: position.coords.longitude })
        setLocationMessage('This location will be saved with the expense.')
        setLocationBusy(false)
      },
      (error) => {
        if (!active) return
        setLocationMessage(error.code === 1
          ? 'Location is blocked. This expense can still be saved.'
          : 'Location is unavailable. This expense can still be saved.')
        setLocationBusy(false)
      },
      { enableHighAccuracy: false, maximumAge: 60000, timeout: 8000 },
    )
    return () => { active = false }
  }, [hasSavedLocation, locationPermission])

  useEffect(() => {
    if (cameraOpen && videoRef.current && cameraStreamRef.current) {
      videoRef.current.srcObject = cameraStreamRef.current
    }
  }, [cameraOpen])

  async function openCamera() {
    setCameraMessage('')
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraMessage('Live camera is unavailable in this browser. Choose a photo instead.')
      return
    }

    const requestId = ++cameraRequestRef.current
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 960 } },
      })
      if (requestId !== cameraRequestRef.current) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }
      cameraStreamRef.current = stream
      setCameraReady(false)
      setCameraOpen(true)
    } catch (error) {
      if (requestId !== cameraRequestRef.current) return
      setCameraMessage(error.name === 'NotAllowedError' || error.name === 'SecurityError'
        ? 'Allow camera access in your browser settings, then try again.'
        : error.name === 'NotFoundError'
          ? 'No camera was found. Choose a photo instead.'
          : 'The camera could not be opened. Check permissions or choose a photo.')
    }
  }

  function choosePhoto(file) {
    if (!file) return
    if (previewObjectUrlRef.current) URL.revokeObjectURL(previewObjectUrlRef.current)
    const previewUrl = URL.createObjectURL(file)
    previewObjectUrlRef.current = previewUrl
    setPhotoUrl(previewUrl)
    setSelectedPhoto(file)
  }

  function captureCameraPhoto() {
    const video = videoRef.current
    if (!video?.videoWidth) {
      setCameraMessage('The camera is still starting. Please wait a moment.')
      return
    }

    const canvas = document.createElement('canvas')
    const scale = Math.min(1, 1600 / Math.max(video.videoWidth, video.videoHeight))
    canvas.width = Math.round(video.videoWidth * scale)
    canvas.height = Math.round(video.videoHeight * scale)
    const context = canvas.getContext('2d')
    if (!context) {
      setCameraMessage('Could not capture this photo. Please try again.')
      return
    }
    context.drawImage(video, 0, 0, canvas.width, canvas.height)
    canvas.toBlob((blob) => {
      if (!blob) {
        setCameraMessage('Could not capture this photo. Please try again.')
        return
      }
      choosePhoto(new File([blob], `tripkhata-${Date.now()}.jpg`, { type: 'image/jpeg' }))
      setCameraOpen(false)
      setCameraReady(false)
      stopCamera()
    }, 'image/jpeg', 0.84)
  }

  return (
    <>
      <FormDialog
        title={expense ? 'Edit this bite' : 'What did you enjoy?'}
        close={onClose}
        onSubmit={(event) => onSubmit(event, expense, selectedPhoto)}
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
        <button type="button" className="photo-upload" onClick={openCamera}>
          {photoUrl ? <img src={mediaUrl(photoUrl)} alt="Selected food" /> : <span className="camera-icon">▧</span>}
          <span>{photoUrl ? 'Retake photo' : 'Live photo'}<small>Use the camera · max 5 MB</small></span>
        </button>
        <button type="button" className="photo-upload" onClick={() => galleryInputRef.current?.click()}>
          {photoUrl ? <img src={mediaUrl(photoUrl)} alt="Selected food" /> : <span className="camera-icon">▧</span>}
          <span>Choose a photo<small>From this device · max 5 MB</small></span>
        </button>
        <input
          ref={galleryInputRef}
          className="photo-file-input"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={(event) => choosePhoto(event.target.files?.[0])}
        />
        <div className={`location-status ${location ? 'has-location' : ''}`} role="status">
          <span className="location-symbol">{location ? '⌖' : '◎'}</span>
          <span className="location-copy"><strong>{locationBusy ? 'Getting location…' : location ? 'Location attached' : 'No location attached'}</strong><small>{locationMessage || (location ? 'Saved location will be kept.' : 'Optional geo-tag')}</small></span>
        </div>
      </div>
      {cameraMessage && !cameraOpen && <p className="form-error" role="status">{cameraMessage}</p>}
      <input type="hidden" name="latitude" value={location?.latitude ?? ''} />
      <input type="hidden" name="longitude" value={location?.longitude ?? ''} />
      <div className="expense-total-line">
        <span>Shared total <small>({totalPortions} portions)</small></span>
        <strong>{formatMoney(totalAmount)}</strong>
      </div>
      </FormDialog>
      {cameraOpen && (
        <div
          className="camera-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setCameraOpen(false)
              setCameraReady(false)
              stopCamera()
            }
          }}
        >
          <section className="camera-card" role="dialog" aria-modal="true" aria-labelledby="camera-title">
            <header><h2 id="camera-title">Take a food photo</h2><button type="button" onClick={() => { setCameraOpen(false); setCameraReady(false); stopCamera() }} aria-label="Close camera">×</button></header>
            <video ref={videoRef} autoPlay playsInline onLoadedMetadata={() => setCameraReady(true)} />
            {cameraMessage && <p className="form-error" role="status">{cameraMessage}</p>}
            <button type="button" className="button button-dark" onClick={captureCameraPhoto} disabled={!cameraReady}>Capture photo</button>
          </section>
        </div>
      )}
    </>
  )
}
