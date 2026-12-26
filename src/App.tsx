import { useEffect, useRef, useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from 'react'

const titles = {
  home: 'Home', signup: 'Sign up', login: 'Login', 'admin-login': 'Admin login',
  browse: 'Browse', sell: 'Sell item', 'my-items': 'My items', requests: 'Requests',
  profile: 'Profile', 'admin-dashboard': 'Admin dashboard', saved: 'Saved items',
  notifications: 'Notifications', 'payment-history': 'Payment history', 'how-it-works': 'How it works',
  'forgot-password': 'Forgot password', 'manage-users': 'Manage users',
  'manage-categories': 'Manage categories', 'manage-complaints': 'Manage complaints', details: 'Item details',
} as const
type Page = keyof typeof titles
type Category = typeof categories[number]
type Listing = {
  id: string; name: string; price: number; category: Category; image?: string
  ownImage?: string; details: string; owned?: boolean
}
type ProfileInfo = { name: string; room: string; phone: string }

const categories = ['Electronics', 'Kitchen', 'Cooling', 'Furniture', 'Books', 'Other'] as const
const assetPathPrefix = '/assets'
const asset = (file: string) => `${assetPathPrefix}/${file}`
const sellPhoto = asset('96fe741fb6eadd11.png')
const initialItems: Listing[] = [
  { id: 'kettle', name: 'Electric kettle', price: 1800, category: 'Kitchen', image: asset('935a7fcfe273f3a0.png'), ownImage: asset('6a3baa495ff3aa5c.png'), details: 'Stainless-steel electric kettle with its power base.', owned: true },
  { id: 'fan', name: 'Table fan', price: 3500, category: 'Cooling', image: asset('c28434a5da538a01.png'), details: 'Compact tabletop fan.', owned: true },
  { id: 'table', name: 'Study table', price: 4200, category: 'Furniture', image: asset('6107007eb95b0b2e.png'), details: 'A compact wooden desk for a hostel room.' },
  { id: 'book', name: 'Calculus book', price: 650, category: 'Books', image: asset('1c9d12baeff1dd30.png'), details: 'Calculus for Everyone.' },
]
const blankProfile: ProfileInfo = { name: '', room: '', phone: '' }
const nav = [
  ['Home', 'home'], ['Browse', 'browse'], ['Categories', 'browse?section=categories'],
  ['Sell item', 'sell'], ['Saved items', 'saved'], ['Notifications', 'notifications'],
  ['Profile', 'profile'], ['Login', 'login'], ['How it works', 'how-it-works'], ['Admin', 'admin-login'],
] as const
const frameIds: Partial<Record<Page, string>> = {
  home: '10:6374', signup: '10:6417', login: '10:6455', 'admin-login': '10:6491', browse: '10:6523',
  sell: '10:6629', 'my-items': '10:6666', requests: '10:6706', profile: '10:6737', 'admin-dashboard': '10:6779',
}
const column = 'w-full max-w-[600px]'
const stack = `${column} grid gap-3`
const control = 'flex min-h-[52px] w-full items-center justify-center rounded-[10px] px-3 text-center font-action text-sm font-bold leading-normal'
const primary = `${control} bg-coffee text-white hover:bg-[#5d3b38] disabled:cursor-not-allowed disabled:bg-[#755c54]`
const secondary = `${control} bg-clay text-[#2f2421] hover:bg-[#dfcfc4]`
const field = 'min-h-[52px] w-full min-w-0 rounded-[10px] bg-white px-[18px] text-[15px] leading-normal text-ink placeholder:text-muted'
const copy = 'font-display text-lg leading-6'
const price = (amount: number) => `PKR ${new Intl.NumberFormat('en-PK').format(amount)}`
const hash = (target: string) => `#/${target}`
const jump = (target: string) => { window.location.hash = hash(target) }
const categoryRoute = (category: string) => `browse?category=${encodeURIComponent(category)}`

function getLocation() {
  const [name, query] = window.location.hash.replace(/^#\/?/, '').split('?')
  return {
    page: (Object.hasOwn(titles, name) ? name : 'home') as Page,
    params: new URLSearchParams(query),
  }
}

function ActionLink({ to, children, className = primary }: { to: string; children: ReactNode; className?: string }) {
  return <a href={hash(to)} className={className}>{children}</a>
}

function Field({ label, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return <input aria-label={label} placeholder={label} className={field} {...props} />
}

function Photo({ src, alt, className = '' }: { src?: string; alt: string; className?: string }) {
  const [failed, setFailed] = useState<string>()
  return src && failed !== src
    ? <img src={src} alt={alt} className={`block object-cover ${className}`} onError={() => setFailed(src)} />
    : <div className={`grid place-items-center bg-[#e8ddd5] px-2 text-center text-sm text-ink ${className}`} role="img" aria-label={`${alt}: no photo available`}>No photo available</div>
}

function Header({ page, params }: { page: Page; params: URLSearchParams }) {
  return (
    <header className="bg-coffee text-white">
      <div className="mx-auto flex min-h-20 max-w-[1440px] flex-col items-start gap-1 px-gutter py-3 lg:flex-row lg:items-center lg:gap-0 lg:pr-[clamp(20px,3vw,44px)] lg:py-0">
        <a className="flex min-h-11 shrink-0 items-center font-display text-[26px] leading-normal text-clay lg:w-[min(17vw,245px)]" href={hash('home')}>Hostel Swap</a>
        <nav aria-label="Main navigation" className="flex w-full min-w-0 flex-wrap gap-x-1 lg:flex-nowrap">
          {nav.map(([label, to]) => {
            const active = page === to && (page !== 'browse' || !params.has('section')) ||
              label === 'Categories' && page === 'browse' && params.has('section')
            return <a key={label} aria-current={active ? 'page' : undefined} className="flex min-h-11 items-center justify-center rounded-[10px] px-2 text-center font-action text-sm font-bold leading-normal hover:bg-[#5d3b38] lg:flex-1 lg:px-0 lg:whitespace-nowrap" href={hash(to)}>{label}</a>
          })}
        </nav>
      </div>
    </header>
  )
}

function ItemGrid({ items, owned = false, from }: { items: Listing[]; owned?: boolean; from: Page }) {
  return (
    <div className={`grid gap-5 min-[500px]:grid-cols-2 ${owned ? 'max-w-[640px]' : 'max-w-[1300px] lg:grid-cols-4'}`}>
      {items.map(item => (
        <article key={item.id} className="flex min-w-0 flex-col rounded-2xl bg-white p-4 pb-[22px]">
          <div className="relative aspect-[278/270]">
            <Photo alt={item.name} src={owned ? item.ownImage || item.image : item.image} className={`w-full ${item.id === 'book' ? 'absolute inset-x-0 top-0 h-[101.48%]' : 'h-full'}`} />
          </div>
          <h2 className="mt-[18px] font-action text-[17px] font-bold leading-[22px] break-words">{item.name}</h2>
          <p className="mt-2 text-[15px] leading-[18px] text-muted">{price(item.price)}</p>
          <div className="mt-auto pt-6">
            <ActionLink to={`details?item=${item.id}&from=${from}`} className={`${secondary} max-w-[150px]`}>
              View details<span className="sr-only"> for {item.name}</span>
            </ActionLink>
          </div>
        </article>
      ))}
    </div>
  )
}

function Home() {
  return (
    <>
      <div className="lg:absolute lg:top-8 lg:left-gutter">
        <h1 tabIndex={-1} className="font-display text-[clamp(38px,5vw,48px)] leading-[normal]">Home</h1>
      </div>
      <div className="mt-5 lg:mt-[13px] lg:ml-[24.57%] lg:w-[61.55%]">
        <Photo src={asset('cbb97356821e1636.png')} alt="A sunny hostel room with a bed, a desk and books" className="aspect-[794/398] w-full" />
      </div>
      <h2 className="mt-[17px] mb-5 font-display text-[32px] leading-[normal]">Your room things deserve a second home</h2>
      <div className={stack}>
        <ActionLink to="browse">Browse items</ActionLink>
        <ActionLink to="sell">Sell an item</ActionLink>
      </div>
      <h2 className="mt-3 mb-5 font-display text-[32px] leading-[normal]">Shop by category</h2>
      <div className="grid grid-cols-2 gap-x-5 gap-y-4 md:grid-cols-3">
        {categories.map(category => <ActionLink key={category} to={categoryRoute(category)} className={`${primary} min-h-24`}>{category}</ActionLink>)}
      </div>
    </>
  )
}

function ProfileFields({ profile, signup = false }: { profile: ProfileInfo; signup?: boolean }) {
  return <>
    <Field label={signup ? 'Full name' : 'Name'} name="name" defaultValue={profile.name} autoComplete="name" required />
    <Field label="Hostel room" name="room" defaultValue={profile.room} required />
    <Field label="Phone number" name="phone" defaultValue={profile.phone} autoComplete="tel" type="tel" required />
  </>
}

function formData(event: FormEvent<HTMLFormElement>) {
  event.preventDefault()
  return new FormData(event.currentTarget)
}

function readProfile(data: FormData): ProfileInfo {
  return { name: String(data.get('name')).trim(), room: String(data.get('room')).trim(), phone: String(data.get('phone')).trim() }
}

function AccountForm({ mode, onSignup }: { mode: 'signup' | 'login' | 'admin-login'; onSignup: (profile: ProfileInfo, email: string) => void }) {
  const signup = mode === 'signup'
  const admin = mode === 'admin-login'
  return (
    <form className={stack} aria-describedby="demo-account" onSubmit={event => {
      const data = formData(event)
      if (signup) onSignup(readProfile(data), String(data.get('email')))
      jump(admin ? 'admin-dashboard' : 'browse')
    }}>
      {signup && <ProfileFields signup profile={blankProfile} />}
      <Field label={admin ? 'Admin email' : 'Email'} name="email" type="email" autoComplete="off" required />
      <Field label="Password" type="password" autoComplete={signup ? 'new-password' : 'off'} required />
      <button className={primary}>{signup ? 'Create account' : admin ? 'Log in as admin' : 'Log in'}</button>
      {signup ? <ActionLink to="login">I have an account</ActionLink> : admin ? <ActionLink to="login">Back to user login</ActionLink> : <>
        <ActionLink to="forgot-password">Forgot password</ActionLink>
        <ActionLink to="signup">Create account</ActionLink>
        <ActionLink to="admin-login">Log in as admin</ActionLink>
      </>}
      <p id="demo-account" className="text-sm text-muted">Demo only. Use sample details, not real credentials.</p>
    </form>
  )
}

function SellForm({ item, onSave }: { item?: Listing; onSave: (item: Listing) => void }) {
  const [photo, setPhoto] = useState(item?.ownImage || item?.image)
  const [fileName, setFileName] = useState('')
  const [photoError, setPhotoError] = useState('')
  const objectUrl = useRef<string | undefined>(undefined)
  const posted = useRef(false)
  useEffect(() => () => {
    if (objectUrl.current && !posted.current) URL.revokeObjectURL(objectUrl.current)
  }, [])
  return (
    <form className={stack} onSubmit={event => {
      const data = formData(event)
      const name = String(data.get('item')).trim()
      if (!name || photoError) return
      posted.current = true
      onSave({
        id: item?.id || `listing-${Date.now()}`, name, category: data.get('category') as Category,
        price: Number(data.get('price')), details: String(data.get('details')).trim(),
        image: objectUrl.current ? photo : item?.image ?? photo,
        ownImage: objectUrl.current ? undefined : item?.ownImage, owned: true,
      })
    }}>
      <Photo src={photo || sellPhoto} alt={item?.name || 'Example: a wooden study desk and chair'} className="mb-2 aspect-[360/320] w-full max-w-[360px] rounded-b-[12px] rounded-t-[50%_56.25%]" />
      <label className={`${field} relative flex cursor-pointer items-center overflow-hidden text-muted focus-within:ring-2 focus-within:ring-coffee`}>
        <span className="truncate">{fileName || 'Choose photo'}</span>
        <input aria-label="Choose photo" type="file" accept="image/*" className="absolute inset-0 size-full cursor-pointer opacity-0" onChange={event => {
          const file = event.currentTarget.files?.[0]
          if (!file) return
          if (!file.type.startsWith('image/')) {
            setPhotoError('Choose an image file.')
            return
          }
          if (objectUrl.current) URL.revokeObjectURL(objectUrl.current)
          objectUrl.current = URL.createObjectURL(file)
          setPhoto(objectUrl.current)
          setFileName(file.name)
          setPhotoError('')
        }} />
      </label>
      {photoError && <p role="alert" className="text-sm text-muted">{photoError}</p>}
      <Field label="Item name" name="item" defaultValue={item?.name} maxLength={90} required />
      <select aria-label="Category" name="category" defaultValue={item?.category || ''} required className={`${field} appearance-none invalid:text-muted`}>
        <option value="" disabled>Category</option>
        {categories.map(category => <option key={category}>{category}</option>)}
      </select>
      <Field label="Price in PKR" name="price" type="number" min="1" max="10000000" defaultValue={item?.price} required />
      <Field label="Condition and details" name="details" defaultValue={item?.details} maxLength={240} required />
      <button className={primary}>{item ? 'Save item' : 'Post item'}</button>
    </form>
  )
}

export default function App() {
  const [{ page, params }, setLocation] = useState(getLocation)
  const [items, setItems] = useState(initialItems)
  const [saved, setSaved] = useState<string[]>([])
  const [profile, setProfile] = useState(blankProfile)
  const [demoEmail, setDemoEmail] = useState('')
  const [request, setRequest] = useState<'Pending' | 'Accepted' | 'Rejected'>('Pending')
  const [query, setQuery] = useState('')
  const [resetNote, setResetNote] = useState(false)
  const main = useRef<HTMLElement>(null)
  const filters = useRef<HTMLDivElement>(null)
  const shouldFocus = useRef(false)
  useEffect(() => {
    const sync = () => {
      shouldFocus.current = true
      setLocation(getLocation())
    }
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  useEffect(() => {
    document.title = `${titles[page]} · Hostel Swap`
    if (!shouldFocus.current) return
    if (page === 'browse' && params.get('section') === 'categories') {
      filters.current?.querySelector<HTMLElement>('a')?.focus()
    } else if (page === 'browse' && params.has('category')) {
      filters.current?.querySelector<HTMLElement>('[aria-current]')?.focus()
    } else {
      window.scrollTo(0, 0)
      main.current?.querySelector('h1')?.focus({ preventScroll: true })
    }
  }, [page, params])

  const category = categories.find(value => value === params.get('category')) ?? 'All'
  const ownedItems = items.filter(item => item.owned)
  const listing = items.find(item => item.id === params.get('item'))
  const editItem = ownedItems.find(item => item.id === params.get('edit'))
  const kettle = items.find(item => item.id === 'kettle')
  const requestSummary = `${kettle?.name || 'Electric kettle'}: request from Ali, room A-4. ${request}.`
  const results = items.filter(item => (category === 'All' || item.category === category) &&
    `${item.name} ${item.category} ${item.details}`.toLowerCase().includes(query.trim().toLowerCase()))

  let content: ReactNode
  switch (page) {
    case 'home':
      content = <Home />
      break
    case 'signup':
    case 'login':
    case 'admin-login':
      content = <AccountForm key={page} mode={page} onSignup={(info, email) => { setProfile(info); setDemoEmail(email) }} />
      break
    case 'browse':
      content = <>
        <div className={column}><Field label="Search items" type="search" value={query} onChange={event => setQuery(event.target.value)} /></div>
        <div ref={filters} aria-label="Filter by category" className="mt-3 mb-8 flex flex-wrap gap-3" role="group">
          {(['All', ...categories] as const).map(value => (
            <a key={value} aria-current={value === category ? 'true' : undefined} href={hash(value === 'All' ? 'browse' : categoryRoute(value))}
              className={`flex min-h-11 w-[118px] items-center justify-center rounded-[10px] font-action text-sm font-bold md:min-h-10 ${value === category ? 'bg-coffee text-white' : 'bg-clay text-[#2f2421] hover:bg-[#dfcfc4]'}`}>
              {value}
            </a>
          ))}
        </div>
        <span role="status" className="sr-only">{results.length} matching items</span>
        {results.length ? <ItemGrid items={results} from="browse" /> : <p className={copy}>No items match your search.</p>}
      </>
      break
    case 'sell':
      content = <SellForm key={editItem?.id || 'new'} item={editItem} onSave={item => {
        setItems(previous => previous.some(existing => existing.id === item.id) ? previous.map(existing => existing.id === item.id ? item : existing) : [...previous, item])
        jump('my-items')
      }} />
      break
    case 'my-items':
      content = <>
        <ItemGrid items={ownedItems} owned from="my-items" />
        <div className={`${stack} mt-5`}>
          {ownedItems.length > 0 && <ActionLink to={`sell?edit=${ownedItems[0].id}`}>Edit item</ActionLink>}
          <ActionLink to="sell">Sell another item</ActionLink>
        </div>
      </>
      break
    case 'requests':
      content = <>
        <p className={`${copy} mb-5`} role="status">{requestSummary}</p>
        <div className={stack}>
          <ActionLink to="details?item=kettle&from=requests">View details</ActionLink>
          <button type="button" className={primary} disabled={request !== 'Pending'} onClick={() => setRequest('Accepted')}>Accept</button>
          <button type="button" className={primary} disabled={request !== 'Pending'} onClick={() => setRequest('Rejected')}>Reject</button>
        </div>
      </>
      break
    case 'profile':
      content = <form className={stack} onSubmit={event => { setProfile(readProfile(formData(event))); jump('home') }}>
        <ProfileFields profile={profile} />
        <button className={primary}>Save profile</button>
        <ActionLink to="my-items">My items</ActionLink>
        <ActionLink to="requests">My requests</ActionLink>
        <ActionLink to="notifications">Messages</ActionLink>
        <ActionLink to="payment-history">Payment history</ActionLink>
        <button className={primary} type="button" onClick={() => { setProfile(blankProfile); setDemoEmail(''); jump('home') }}>Log out</button>
      </form>
      break
    case 'admin-dashboard':
      content = <>
        <p className={copy}>{demoEmail ? 3 : 2} users, {items.length} items, 1 request</p>
        {kettle && <p className={`${copy} mt-5`}>{kettle.name}, {price(kettle.price)}</p>}
        <div className={`${stack} mt-[84px]`}>
          <ActionLink to="manage-users">Manage users</ActionLink>
          <ActionLink to="manage-categories">Manage categories</ActionLink>
          <ActionLink to="manage-complaints">Manage complaints</ActionLink>
        </div>
      </>
      break
    case 'saved': {
      const savedItems = items.filter(item => saved.includes(item.id))
      content = savedItems.length ? <ItemGrid items={savedItems} from="saved" /> : <div className={stack}><p className={copy}>No saved items yet. Open an item to save it for later.</p><ActionLink to="browse">Browse items</ActionLink></div>
      break
    }
    case 'details': {
      const origin = params.get('from')
      const from = origin === 'my-items' || origin === 'saved' || origin === 'requests' ? origin : 'browse'
      content = listing ? <div className={stack}>
        <Photo alt={listing.name} src={from === 'my-items' ? listing.ownImage || listing.image : listing.image} className="aspect-[278/270] w-full max-w-[360px]" />
        <p className={copy}>{price(listing.price)} · {listing.category}</p>
        <p className="text-[15px] text-muted">{listing.details}</p>
        <button className={primary} type="button" aria-pressed={saved.includes(listing.id)} onClick={() => setSaved(ids => ids.includes(listing.id) ? ids.filter(id => id !== listing.id) : [...ids, listing.id])}>{saved.includes(listing.id) ? 'Remove from saved items' : 'Save item'}</button>
        {from === 'my-items' && <ActionLink to={`sell?edit=${listing.id}`}>Edit item</ActionLink>}
        <ActionLink to={from} className={secondary}>Back to {titles[from].toLowerCase()}</ActionLink>
      </div> : <div className={stack}><p className={copy}>This item is unavailable.</p><ActionLink to="browse">Back to browse</ActionLink></div>
      break
    }
    case 'notifications':
      content = <div className={stack}><p className={copy}>{requestSummary}</p><ActionLink to="requests">View request</ActionLink></div>
      break
    case 'forgot-password':
      content = <form className={stack} onSubmit={event => { event.preventDefault(); setResetNote(true) }}>
        <Field label="Email" type="email" required />
        <button className={primary}>Request password reset</button>
        {resetNote && <p role="status" className="text-sm text-muted">This demo does not send password reset emails.</p>}
        <ActionLink to="login">Back to user login</ActionLink>
      </form>
      break
    case 'manage-users':
      content = <div className={stack}><ul className={`${copy} grid gap-3`}><li>Ali · Room A-4</li><li>Sample hostel resident</li>{demoEmail && <li className="break-all">{profile.name || demoEmail} · Demo user</li>}</ul><ActionLink to="admin-dashboard">Back to dashboard</ActionLink></div>
      break
    case 'manage-categories':
      content = <div className={stack}><ul className={`${copy} grid gap-3`}>{categories.map(value => <li key={value}>{value} · {items.filter(item => item.category === value).length} items</li>)}</ul><ActionLink to="admin-dashboard">Back to dashboard</ActionLink></div>
      break
    case 'manage-complaints':
      content = <div className={stack}><p className={copy}>No complaints in this demo.</p><ActionLink to="admin-dashboard">Back to dashboard</ActionLink></div>
      break
    case 'payment-history':
      content = <div className={stack}><p className={copy}>No payments in this demo.</p><ActionLink to="profile">Back to profile</ActionLink></div>
      break
    case 'how-it-works':
      content = <div className={stack}><p className={copy}>Browse by category or post an item you no longer need. Save listings you like and find your listings and requests under Profile.</p><ActionLink to="browse">Browse items</ActionLink><ActionLink to="sell">Sell an item</ActionLink></div>
      break
  }

  return (
    <div className="min-h-dvh bg-paper text-ink" data-node-id={frameIds[page]}>
      <Header page={page} params={params} />
      <main ref={main} className={`relative mx-auto max-w-[1440px] px-gutter pt-8 pb-8 ${page === 'browse' ? 'min-[1350px]:pr-[65px]' : ''}`}>
        {page !== 'home' && <h1 tabIndex={-1} className="mb-6 font-display text-[clamp(38px,5vw,48px)] leading-[64px]">{page === 'details' && listing ? listing.name : titles[page]}</h1>}
        {content}
      </main>
    </div>
  )
}
