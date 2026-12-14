import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { reserve, hasEventAccess, eventGuestName } from '../store'
import Reveal from '../components/Reveal'
import { Link, useNavigate } from 'react-router-dom'

const calendarTitle = 'Traditional Engagement: Omolara & Adefemi'
const calendarLocation = 'Dejavu Event Centre, Dejavu Hotel and Suites, Plot 3, 4 G.R.A, 7 & 8 El Shaddai Rd, Alagbaka, Akure 340106, Ondo State'
const calendarDescription = 'Traditional engagement for Omolara and Adefemi. Reception follows immediately at the same venue.'
const calendarStart = '20270329T100000'
const calendarEnd = '20270329T110000'
const calendarDetails = `${calendarDescription} The invitation does not specify an end time, so this calendar event is set for one hour.`

const escapeCalendarText = (value) => value
  .replace(/\\/g, '\\\\')
  .replace(/\n/g, '\\n')
  .replace(/,/g, '\\,')
  .replace(/;/g, '\\;')

export default function RSVP() {
  const [authorized, setAuthorized] = useState(hasEventAccess)
  const [f, setF] = useState({ name: eventGuestName(), phone: '', email: '', seats: 1, traditional: true, note: '' })
  const [err, setErr] = useState(''), [code, setCode] = useState(''), [busy, setBusy] = useState(false)
  const [qr, setQr] = useState(''), [qrErr, setQrErr] = useState('')
  const set = (k, v) => setF(p => ({ ...p, [k]: v }))
  const navigate = useNavigate()

  const generateQr = async (reservationCode) => {
    setQrErr('')
    try {
      setQr(await QRCode.toDataURL(reservationCode, { errorCorrectionLevel: 'H', margin: 2, width: 280 }))
    } catch (x) {
      setQrErr(`Could not create your QR code: ${x.message}`)
    }
  }

  const googleCalendarUrl = () => {
    const url = new URL('https://calendar.google.com/calendar/render')
    url.search = new URLSearchParams({
      action: 'TEMPLATE',
      text: calendarTitle,
      dates: `${calendarStart}/${calendarEnd}`,
      ctz: 'Africa/Lagos',
      details: calendarDetails,
      location: calendarLocation
    })
    return url.toString()
  }

  const downloadCalendarInvite = () => {
    const timestamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
    const invite = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Omolara and Adefemi//Wedding Invitation//EN',
      'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT',
      `UID:${code}@omolara-adefemi-wedding`,
      `DTSTAMP:${timestamp}`,
      'DTSTART:20270329T090000Z',
      'DTEND:20270329T100000Z',
      `SUMMARY:${escapeCalendarText(calendarTitle)}`,
      `LOCATION:${escapeCalendarText(calendarLocation)}`,
      `DESCRIPTION:${escapeCalendarText(calendarDetails)}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeCalendarText(calendarTitle)}`,
      'TRIGGER:-P1D',
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n')
    const url = URL.createObjectURL(new Blob([invite], { type: 'text/calendar;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `wedding-reminder-${code}.ics`
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  useEffect(() => {
    if (!hasEventAccess()) {
      navigate('/access', { replace: true })
      return
    }
    setAuthorized(true)
  }, [navigate])

  const submit = async (e) => {
    e.preventDefault(); setErr('')
    if (!f.traditional) return setErr('Please confirm you will attend.')
    setBusy(true)
    try {
      const reservationCode = await reserve(f)
      setCode(reservationCode)
      await generateQr(reservationCode)
    } catch (x) { setErr(x.message) }
    setBusy(false)
  }

  if (!authorized) return null

  return (
    <section className="sec dark" style={{ minHeight: '100vh', paddingTop: '160px' }}>
      
      {/* Wedding Invitation Image */}
      <Reveal>
        <div className="invite-frame">
          <img
            src="/invitation.jpg"
            alt="Wedding Invitation"
            className="invite-img"
          />
        </div>
      </Reveal>

      <Reveal><h2>Reserve Your Seat 29 March 2027</h2></Reveal>
      
      {code ? (
        <Reveal delay={100}>
          <div className="card ok">
            <h3>You're on the list!</h3>
            <p>Your reservation code</p>
            <div className="code">{code}</div>
            <div className="ticket-qr">
              {qr ? (
                <>
                  <img src={qr} alt={`Entry QR code for reservation ${code}`} />
                  <a className="btn" href={qr} download={`wedding-ticket-${code}.png`}>
                    Save QR code
                  </a>
                  <p>Save this image to your phone or print it, then show it at the entrance on the event day.</p>
                </>
              ) : qrErr ? (
                <>
                  <p className="err" role="alert">{qrErr}</p>
                  <button className="btn" type="button" onClick={() => generateQr(code)}>Try again</button>
                </>
              ) : <p role="status">Preparing your QR code…</p>}
            </div>
            <div className="calendar-actions">
              <a className="btn" href={googleCalendarUrl()} target="_blank" rel="noreferrer">
                Add to Google Calendar
              </a>
              <button className="btn" type="button" onClick={downloadCalendarInvite}>
                Download calendar reminder
              </button>
              <p>{calendarDetails} Event time is Nigeria time (WAT).</p>
            </div>
            <Link to="/" className="btn" style={{ marginTop: '20px', textDecoration: 'none' }}>Back to Home</Link>
          </div>
        </Reveal>
      ) : (
        <Reveal delay={100}>
          <form className="card form" onSubmit={submit}>
            <label>Full name<input required value={f.name} readOnly /></label>
            <label>Phone / WhatsApp<input required type="tel" value={f.phone} onChange={e => set('phone', e.target.value)} /></label>
            <label>Email (optional)<input type="email" value={f.email} onChange={e => set('email', e.target.value)} /></label>
            <label>Number of seats (including you)
              <div className="step">
                <button type="button" onClick={() => set('seats', Math.max(1, f.seats - 1))}>−</button>
                <b>{f.seats}</b>
                <button type="button" onClick={() => set('seats', Math.min(6, f.seats + 1))}>+</button>
              </div>
            </label>
            <label className="chk">
              <input type="checkbox" checked={f.traditional} onChange={x => set('traditional', x.target.checked)} />
              I will attend the Traditional Wedding
            </label>
            <label>Message to the couple (optional)<textarea rows="3" value={f.note} onChange={e => set('note', e.target.value)} /></label>
            {err && <p className="err">{err}</p>}
            <button className="btn" disabled={busy}>
              {busy ? 'Reserving…' : 'Confirm reservation'}
            </button>
          </form>
        </Reveal>
      )}
    </section>
  )
}