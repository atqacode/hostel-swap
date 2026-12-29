import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type InputHTMLAttributes,
  type ReactNode,
} from 'react'

const API_URL = 'https://hostel-swap-production.up.railway.app';

type ApiCategory = {
  category_id: number
  category_name: string
}

type ApiProduct = {
  product_id: number
  seller_id: number
  category_id: number
  product_name: string
  description: string | null
  price: string | number
  availability_date: string | null
  status: string
  created_at: string
  image_url: string | null
  condition: string | null
  category_name: string
  seller_name: string
  saved_id?: number
}

type Student = {
  student_id: number
  full_name: string
  email: string
  phone: string | null
  hostel_room: string | null
  role?: string
  is_verified?: boolean
  is_blocked?: boolean
}

type Listing = {
  id: string
  productId?: number
  sellerId?: number
  name: string
  price: number
  category: string
  categoryId?: number
  image?: string
  details: string
  sellerName?: string
  availabilityDate?: string
  condition?: string
  status?: string
  savedId?: number
  createdAt?: string
}

type RequestItem = {
  request_id: number
  product_id: number
  buyer_id: number
  seller_id: number
  product_name: string
  buyer_name: string
  seller_name: string
  message: string | null
  status: string
  created_at: string
}

type NotificationItem = {
  notification_id: number
  title: string
  message: string
  is_read: boolean
  created_at: string
}

type ProfileInfo = {
  name: string
  room: string
  phone: string
}

type AdminStats = {
  total_students: number
  total_products: number
  available_products: number
  sold_products: number
  pending_requests: number
  total_categories: number
  pending_reports: number
  resolved_reports: number
}

type ProductReport = {
  report_id: number
  product_id: number
  reporter_id: number
  reason: string
  details: string | null
  description?: string | null
  status: string
  created_at: string
  product_name: string
  reporter_name: string
  seller_name: string
}

const titles = {
  home: 'Home',
  signup: 'Sign up',
  login: 'Login',
  'admin-login': 'Admin login',
  browse: 'Browse',
  sell: 'Sell item',
  'my-items': 'My items',
  requests: 'Requests',
  profile: 'Profile',
  'admin-dashboard': 'Admin dashboard',
  saved: 'Saved items',
  notifications: 'Notifications',
  'payment-history': 'Payment history',
  'how-it-works': 'How it works',
  'forgot-password': 'Forgot password',
  'manage-users': 'Manage users',
  'manage-products': 'Manage products',
  'manage-categories': 'Manage categories',
  'manage-complaints': 'Manage complaints',
  details: 'Item details',
} as const

type Page = keyof typeof titles

const defaultCategories = [
  'Electronics',
  'Kitchen',
  'Cooling',
  'Furniture',
  'Books',
  'Other',
]

const asset = (file: string) =>
  `${import.meta.env.BASE_URL}assets/${file}`

const nav = [
  ['Home', 'home'],
  ['Browse', 'browse'],
  ['Categories', 'browse?section=categories'],
  ['Sell item', 'sell'],
  ['Saved items', 'saved'],
  ['Requests', 'requests'],
  ['Notifications', 'notifications'],
  ['Profile', 'profile'],
  ['Login', 'login'],
  ['How it works', 'how-it-works'],
  ['Admin', 'admin-login'],
] as const

const column = 'w-full max-w-[600px]'
const stack = `${column} grid gap-3`

const control =
  'flex min-h-[52px] w-full items-center justify-center rounded-[10px] px-3 text-center font-action text-sm font-bold leading-normal'

const primary =
  `${control} bg-coffee text-white hover:bg-[#5d3b38] disabled:cursor-not-allowed disabled:bg-[#755c54]`

const secondary =
  `${control} bg-clay text-[#2f2421] hover:bg-[#dfcfc4] disabled:cursor-not-allowed disabled:opacity-60`

const field =
  'min-h-[52px] w-full min-w-0 rounded-[10px] bg-white px-[18px] text-[15px] leading-normal text-ink placeholder:text-muted'

const copy = 'font-display text-lg leading-6'

const price = (amount: number) =>
  `PKR ${new Intl.NumberFormat('en-PK').format(amount)}`

const hash = (target: string) => `#/${target}`

const jump = (target: string) => {
  window.location.hash = hash(target)
}
const categoryRoute = (category: string) =>
  `browse?category=${encodeURIComponent(category)}`
function getMinimumAvailabilityDate() {
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  date.setMonth(date.getMonth() + 2)

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function getLocation() {
  const [name, query] = window.location.hash
    .replace(/^#\/?/, '')
    .split('?')

  return {
    page: (Object.hasOwn(titles, name) ? name : 'home') as Page,
    params: new URLSearchParams(query),
  }
}

async function api<T = any>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(data.message || 'Something went wrong')
  }

  return data as T
}

function mapApiProduct(product: ApiProduct): Listing {
  return {
    id: String(product.product_id),
    productId: product.product_id,
    sellerId: product.seller_id,
    name: product.product_name,
    price: Number(product.price),
    category: product.category_name || 'Other',
    categoryId: product.category_id,
    image: product.image_url || undefined,
    details: product.description || '',
    sellerName: product.seller_name || '',
    availabilityDate: product.availability_date || undefined,
    condition: product.condition || undefined,
    status: product.status || 'available',
    savedId: product.saved_id,
    createdAt: product.created_at,
  }
}

function ActionLink({
  to,
  children,
  className = primary,
}: {
  to: string
  children: ReactNode
  className?: string
}) {
  return (
    <a href={hash(to)} className={className}>
      {children}
    </a>
  )
}

function Field({
  label,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <input
      aria-label={label}
      placeholder={label}
      className={field}
      {...props}
    />
  )
}

function Photo({
  src,
  alt,
  className = '',
}: {
  src?: string
  alt: string
  className?: string
}) {
  const [failed, setFailed] = useState<string>()

  const base = import.meta.env.BASE_URL
  const cleanSrc = src?.replace(/^\/+/, '')

  const imageSrc = src
    ? /^(data:|blob:|https?:\/\/)/i.test(src)
      ? src
      : cleanSrc?.startsWith(base.replace(/^\/+/, ''))
        ? `/${cleanSrc}`
        : `${base}${cleanSrc}`
    : undefined

  return imageSrc && failed !== imageSrc ? (
    <img
      src={imageSrc}
      alt={alt}
      className={`block object-cover ${className}`}
      onError={() => setFailed(imageSrc)}
    />
  ) : (
    <div
      className={`grid place-items-center bg-[#e8ddd5] px-2 text-center text-sm text-ink ${className}`}
      role="img"
      aria-label={`${alt}: no photo available`}
    >
      No photo available
    </div>
  )
}

function Header({
  page,
  params,
  user,
}: {
  page: Page
  params: URLSearchParams
  user: Student | null
}) {
  return (
    <header className="bg-coffee text-white">
      <div className="mx-auto flex min-h-20 max-w-[1440px] flex-col items-start gap-1 px-gutter py-3 lg:flex-row lg:items-center lg:gap-0 lg:pr-[clamp(20px,3vw,44px)] lg:py-0">
        <a
          className="flex min-h-11 shrink-0 items-center font-display text-[26px] leading-normal text-clay lg:w-[min(17vw,245px)]"
          href={hash('home')}
        >
          Hostel Swap
        </a>

        <nav
          aria-label="Main navigation"
          className="flex w-full min-w-0 flex-wrap gap-x-1 lg:flex-nowrap"
        >
          {nav.map(([label, to]) => {
            const targetPage = to.split('?')[0]
            const active =
              (page === targetPage &&
                (targetPage !== 'browse' || !params.has('section'))) ||
              (label === 'Categories' &&
                page === 'browse' &&
                params.get('section') === 'categories')

            if (label === 'Login' && user) return null

            return (
              <a
                key={label}
                aria-current={active ? 'page' : undefined}
                className="flex min-h-11 items-center justify-center rounded-[10px] px-2 text-center font-action text-sm font-bold leading-normal hover:bg-[#5d3b38] lg:flex-1 lg:px-0 lg:whitespace-nowrap"
                href={hash(to)}
              >
                {label}
              </a>
            )
          })}
        </nav>
      </div>
    </header>
  )
}

function ItemGrid({
  items,
  from,
  onDelete,
}: {
  items: Listing[]
  from: Page
  onDelete?: (item: Listing) => void
}) {
  return (
    <div className="grid gap-5 min-[500px]:grid-cols-2 lg:grid-cols-4">
      {items.map(item => {
        const sold = item.status === 'sold'

        return (
          <article
            key={item.id}
            className="flex min-w-0 flex-col rounded-2xl bg-white p-4 pb-[22px]"
          >
            <Photo
              alt={item.name}
              src={item.image}
              className="aspect-[278/270] w-full"
            />

            <h2 className="mt-[18px] break-words font-action text-[17px] font-bold leading-[22px]">
              {item.name}
            </h2>

            <p className="mt-2 text-[15px] leading-[18px] text-muted">
              {price(item.price)}
            </p>

            <p className="mt-1 text-sm text-muted">{item.category}</p>

            <p
              className={`mt-3 inline-flex w-fit rounded-full px-3 py-1 text-xs font-bold ${
                sold
                  ? 'bg-[#f4dddd] text-[#8b2929]'
                  : 'bg-[#e2efe3] text-[#286333]'
              }`}
            >
              {sold ? 'Sold' : 'Available'}
            </p>

            <div className="mt-auto grid gap-2 pt-6">
              <ActionLink
                to={`details?item=${item.id}&from=${from}`}
                className={secondary}
              >
                View details
              </ActionLink>

              {onDelete && (
                <button
                  type="button"
                  className={primary}
                  onClick={() => onDelete(item)}
                >
                  Delete item
                </button>
              )}
            </div>
          </article>
        )
      })}
    </div>
  )
}

function ProfileFields({
  profile,
  signup = false,
}: {
  profile: ProfileInfo
  signup?: boolean
}) {
  return (
    <>
      <Field
        label={signup ? 'Full name' : 'Name'}
        name="name"
        defaultValue={profile.name}
        autoComplete="name"
        required
      />
      <Field
        label="Hostel room"
        name="room"
        defaultValue={profile.room}
        required
      />
      <Field
        label="Phone number"
        name="phone"
        defaultValue={profile.phone}
        autoComplete="tel"
        type="tel"
        required
      />
    </>
  )
}

function readProfile(data: FormData): ProfileInfo {
  return {
    name: String(data.get('name') || '').trim(),
    room: String(data.get('room') || '').trim(),
    phone: String(data.get('phone') || '').trim(),
  }
}

function AccountForm({
  mode,
  onSignup,
  onLogin,
}: {
  mode: 'signup' | 'login' | 'admin-login'
  onSignup: (profile: ProfileInfo, email: string, password: string) => Promise<void>
  onLogin: (email: string, password: string, admin: boolean) => Promise<void>
}) {
  const signup = mode === 'signup'
  const admin = mode === 'admin-login'
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  return (
    <form
      className={stack}
      onSubmit={async event => {
        event.preventDefault()
        setError('')
        setLoading(true)

        const data = new FormData(event.currentTarget)
        const email = String(data.get('email') || '')
        const password = String(data.get('password') || '')

        try {
          if (signup) {
            await onSignup(readProfile(data), email, password)
          } else {
            await onLogin(email, password, admin)
          }
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Request failed')
        } finally {
          setLoading(false)
        }
      }}
    >
      {signup && <ProfileFields signup profile={{ name: '', room: '', phone: '' }} />}

      <Field
        label={admin ? 'Admin email' : 'Email'}
        name="email"
        type="email"
        autoComplete="email"
        required
      />

      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete={signup ? 'new-password' : 'current-password'}
        minLength={6}
        required
      />

      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}

      <button className={primary} disabled={loading}>
        {loading
          ? 'Please wait...'
          : signup
            ? 'Create account'
            : admin
              ? 'Log in as admin'
              : 'Log in'}
      </button>

      {signup ? (
        <ActionLink to="login">I have an account</ActionLink>
      ) : admin ? (
        <ActionLink to="login">Back to user login</ActionLink>
      ) : (
        <>
          <ActionLink to="forgot-password">Forgot password</ActionLink>
          <ActionLink to="signup">Create account</ActionLink>
          <ActionLink to="admin-login">Log in as admin</ActionLink>
        </>
      )}
    </form>
  )
}

function SellForm({
  item,
  categories,
  categoryRecords,
  onSave,
}: {
  item?: Listing
  categories: string[]
  categoryRecords: ApiCategory[]
  onSave: (item: {
    name: string
    categoryId: number
    price: number
    details: string
    condition: string
    availabilityDate: string
    image?: string
  }) => Promise<void>
}) {
  const [photo, setPhoto] = useState(item?.image || '')
  const [fileName, setFileName] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const minimumDate = getMinimumAvailabilityDate()
  const existingDate = item?.availabilityDate?.slice(0, 10) || ''
  const minimumInputDate =
    existingDate && existingDate < minimumDate
      ? existingDate
      : minimumDate

  return (
    <form
      className={stack}
      onSubmit={async event => {
        event.preventDefault()
        setError('')
        setLoading(true)

        const data = new FormData(event.currentTarget)
        const categoryName = String(data.get('category'))
        const categoryId = categoryRecords.find(
          category => category.category_name === categoryName
        )?.category_id

        if (!categoryId) {
          setError('Please select a valid category.')
          setLoading(false)
          return
        }

        const availabilityDate = String(data.get('availability_date') || '')

        if (!availabilityDate) {
          setError('Please select an availability date.')
          setLoading(false)
          return
        }

        const dateIsUnchanged =
          Boolean(item) && availabilityDate === existingDate

        if (!dateIsUnchanged && availabilityDate < minimumDate) {
          setError('The availability date must be at least two months from today.')
          setLoading(false)
          return
        }

        const itemName = String(data.get('item') || '').trim()
        const itemPrice = Number(data.get('price'))
        const description = String(data.get('details') || '').trim()

        if (
          !itemName ||
          !description ||
          !Number.isFinite(itemPrice) ||
          itemPrice <= 0
        ) {
          setError('Please enter a valid name, description and price.')
          setLoading(false)
          return
        }

        try {
          await onSave({
            name: itemName,
            categoryId,
            price: itemPrice,
            details: description,
            condition: String(data.get('condition')),
            availabilityDate,
            image: photo || undefined,
          })
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Could not save item')
        } finally {
          setLoading(false)
        }
      }}
    >
      <Photo
        src={photo || asset('96fe741fb6eadd11.png')}
        alt={item?.name || 'Product preview'}
        className="mb-2 aspect-[360/320] w-full max-w-[360px] rounded-b-[12px] rounded-t-[50%_56.25%]"
      />

      <label className={`${field} relative flex cursor-pointer items-center overflow-hidden text-muted`}>
        <span className="truncate">{fileName || 'Choose product photo'}</span>
        <input
          aria-label="Choose product photo"
          type="file"
          accept="image/*"
          className="absolute inset-0 size-full cursor-pointer opacity-0"
          onChange={event => {
            const file = event.currentTarget.files?.[0]
            if (!file) return

            if (!file.type.startsWith('image/')) {
              setError('Please choose an image file.')
              return
            }

            if (file.size > 4 * 1024 * 1024) {
              setError('Image must be smaller than 4 MB.')
              return
            }

            const reader = new FileReader()
            reader.onload = () => {
              setPhoto(String(reader.result))
              setFileName(file.name)
              setError('')
            }
            reader.onerror = () => setError('Could not read this image.')
            reader.readAsDataURL(file)
          }}
        />
      </label>

      <Field
        label="Item name"
        name="item"
        defaultValue={item?.name}
        maxLength={90}
        required
      />

      <select
        aria-label="Category"
        name="category"
        defaultValue={item?.category || ''}
        required
        className={`${field} appearance-none`}
      >
        <option value="" disabled>Category</option>
        {categories.map(category => (
          <option key={category} value={category}>{category}</option>
        ))}
      </select>

      <Field
        label="Price in PKR"
        name="price"
        type="number"
        min="1"
        max="10000000"
        defaultValue={item?.price}
        required
      />

      <select
        aria-label="Item condition"
        name="condition"
        defaultValue={item?.condition || 'Good'}
        className={`${field} appearance-none`}
        required
      >
        <option value="New">New</option>
        <option value="Like New">Like New</option>
        <option value="Good">Good</option>
        <option value="Fair">Fair</option>
        <option value="Used">Used</option>
      </select>

      <label className="grid gap-2 text-sm text-muted">
        Available from (at least two months from today)
        <input
          type="date"
          name="availability_date"
          min={minimumInputDate}
          defaultValue={existingDate}
          className={field}
          required
        />
      </label>

      <label className="grid gap-2 text-sm text-muted">
        Description
        <textarea
          name="details"
          defaultValue={item?.details}
          maxLength={240}
          required
          rows={4}
          className={`${field} py-3`}
          placeholder="Describe your item"
        />
      </label>

      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}

      <button className={primary} disabled={loading}>
        {loading ? 'Saving...' : item ? 'Save changes' : 'Post item'}
      </button>
    </form>
  )
}

export default function App() {
  const [{ page, params }, setLocation] = useState(getLocation)

  const [user, setUser] = useState<Student | null>(() => {
    try {
      const stored = localStorage.getItem('hostelSwapUser')
      return stored ? JSON.parse(stored) as Student : null
    } catch {
      return null
    }
  })

  const [items, setItems] = useState<Listing[]>([])
  const [savedItems, setSavedItems] = useState<Listing[]>([])
  const [requests, setRequests] = useState<RequestItem[]>([])
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [apiCategories, setApiCategories] = useState<ApiCategory[]>([])
  const [adminStudents, setAdminStudents] = useState<Student[]>([])
  const [adminLoading, setAdminLoading] = useState(false)

  const [adminStats, setAdminStats] = useState<AdminStats | null>(null)
  const [adminProducts, setAdminProducts] = useState<ApiProduct[]>([])
  const [reports, setReports] = useState<ProductReport[]>([])

  const [reportReason, setReportReason] = useState('Inappropriate content')
  const [reportDescription, setReportDescription] = useState('')
  const [reporting, setReporting] = useState(false)

  const [newCategory, setNewCategory] = useState('')
  const [editingCategory, setEditingCategory] = useState<number | null>(null)
  const [editingCategoryName, setEditingCategoryName] = useState('')

  const [query, setQuery] = useState('')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [conditionFilter, setConditionFilter] = useState('All')
  const [sortBy, setSortBy] = useState('newest')

  const [message, setMessage] = useState('')
  const main = useRef<HTMLElement>(null)

  const categories = apiCategories.length
    ? apiCategories.map(category => category.category_name)
    : defaultCategories

  const profile: ProfileInfo = {
    name: user?.full_name || '',
    room: user?.hostel_room || '',
    phone: user?.phone || '',
  }

  const refreshData = async () => {
    const [products, categoryData] = await Promise.all([
      api<ApiProduct[]>('/api/products'),
      api<ApiCategory[]>('/api/categories'),
    ])

    setItems(products.map(mapApiProduct))
    setApiCategories(categoryData)
  }

  const refreshUserData = async (studentId: number) => {
    const [mySaved, myRequests, myNotifications] = await Promise.all([
      api<ApiProduct[]>(`/api/saved-items/${studentId}`),
      api<RequestItem[]>(`/api/requests/${studentId}`),
      api<NotificationItem[]>(`/api/notifications/${studentId}`),
    ])

    setSavedItems(mySaved.map(mapApiProduct))
    setRequests(myRequests)
    setNotifications(myNotifications)
  }

  const refreshAdminStudents = async () => {
    setAdminLoading(true)

    try {
      const data = await api<Student[]>('/api/admin/students')
      setAdminStudents(data)
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Could not load students')
    } finally {
      setAdminLoading(false)
    }
  }

  const refreshAdminStats = async () => {
    try {
      const data = await api<{ statistics: AdminStats }>('/api/admin/stats')
      setAdminStats(data.statistics)
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Could not load dashboard statistics')
    }
  }

  const refreshAdminProducts = async () => {
    try {
      const data = await api<ApiProduct[]>('/api/admin/products')
      setAdminProducts(data)
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Could not load products')
    }
  }

  const refreshReports = async () => {
    try {
      const data = await api<ProductReport[]>('/api/admin/reports')
      setReports(data)
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Could not load reports')
    }
  }

  const updateStudentStatus = async (
    studentId: number,
    action: 'verify' | 'block' | 'unblock'
  ) => {
    setAdminLoading(true)

    try {
      await api(`/api/admin/students/${studentId}/${action}`, {
        method: 'PUT',
      })

      await refreshAdminStudents()

      const messages = {
        verify: 'Student verified successfully!',
        block: 'Student blocked successfully!',
        unblock: 'Student unblocked successfully!',
      }

      setMessage(messages[action])
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Could not update student')
    } finally {
      setAdminLoading(false)
    }
  }

  const reportProduct = async (productId: number) => {
    if (!requireLogin()) return

    setReporting(true)

    try {
      await api('/api/reports', {
        method: 'POST',
        body: JSON.stringify({
          product_id: productId,
          reporter_id: user!.student_id,
          reason: reportReason,
          details: reportDescription.trim(),
        }),
      })

      setMessage('Product reported successfully. The admin will review it.')
      setReportDescription('')
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Could not report product')
    } finally {
      setReporting(false)
    }
  }

  const deleteAdminProduct = async (productId: number) => {
    if (!window.confirm('Are you sure you want to remove this product?')) return

    try {
      await api(`/api/admin/products/${productId}`, {
        method: 'DELETE',
      })

      await Promise.all([
        refreshAdminProducts(),
        refreshData(),
        refreshAdminStats(),
      ])

      setMessage('Product removed successfully.')
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Could not remove product')
    }
  }

  const resolveReport = async (reportId: number) => {
    try {
      await api(`/api/admin/reports/${reportId}/resolve`, {
        method: 'PUT',
      })

      await Promise.all([refreshReports(), refreshAdminStats()])
      setMessage('Report marked as resolved.')
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Could not resolve report')
    }
  }

  const addCategory = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const name = newCategory.trim()
    if (!name) return

    try {
      await api('/api/categories', {
        method: 'POST',
        body: JSON.stringify({ category_name: name }),
      })

      setNewCategory('')
      await Promise.all([refreshData(), refreshAdminStats()])
      setMessage('Category added successfully.')
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Could not add category')
    }
  }

  const saveCategory = async (categoryId: number) => {
    const name = editingCategoryName.trim()
    if (!name) return

    try {
      await api(`/api/categories/${categoryId}`, {
        method: 'PUT',
        body: JSON.stringify({ category_name: name }),
      })

      setEditingCategory(null)
      setEditingCategoryName('')
      await Promise.all([refreshData(), refreshAdminStats()])
      setMessage('Category updated successfully.')
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Could not update category')
    }
  }

  const deleteCategory = async (categoryId: number, name: string) => {
    if (!window.confirm(`Delete the category "${name}"?`)) return

    try {
      await api(`/api/categories/${categoryId}`, {
        method: 'DELETE',
      })

      await Promise.all([refreshData(), refreshAdminStats()])
      setMessage('Category deleted successfully.')
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Could not delete category')
    }
  }

  useEffect(() => {
    refreshData().catch(err => {
      console.error(err)
      setMessage('Could not load products. Check that your backend is running.')
    })
  }, [])

  useEffect(() => {
    if (!user) {
      setSavedItems([])
      setRequests([])
      setNotifications([])
      return
    }

    refreshUserData(user.student_id).catch(err => {
      console.error(err)
      setMessage(err.message)
    })
  }, [user?.student_id])

  useEffect(() => {
    if (page === 'requests' && user) {
      refreshUserData(user.student_id).catch(err => {
        console.error(err)
        setMessage(err instanceof Error ? err.message : 'Could not load requests')
      })
    }
  }, [page, user?.student_id])

  useEffect(() => {
    const sync = () => setLocation(getLocation())
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])

  useEffect(() => {
    document.title = `${titles[page]} · Hostel Swap`
    window.scrollTo(0, 0)
    main.current?.querySelector('h1')?.focus({ preventScroll: true })
  }, [page, params])

  useEffect(() => {
    if (user?.role !== 'admin') return

    if (page === 'manage-users') refreshAdminStudents()
    if (page === 'admin-dashboard') refreshAdminStats()
    if (page === 'manage-products') refreshAdminProducts()
    if (page === 'manage-complaints') refreshReports()
  }, [page, user?.role])

  const category =
    categories.find(value => value === params.get('category')) || 'All'

  const listing = items.find(item => item.id === params.get('item'))
  const editItem = items.find(item => item.id === params.get('edit'))

  const ownedItems = items.filter(
    item => Number(item.sellerId) === Number(user?.student_id)
  )

  const filteredResults = items.filter(item => {
    const available = item.status === 'available' || !item.status
    const matchesCategory = category === 'All' || item.category === category
    const searchText = `${item.name} ${item.category} ${item.details}`.toLowerCase()
    const matchesSearch = searchText.includes(query.trim().toLowerCase())
    const minimum = minPrice.trim() === '' ? null : Number(minPrice)
    const maximum = maxPrice.trim() === '' ? null : Number(maxPrice)
    const matchesMinPrice = minimum === null || item.price >= minimum
    const matchesMaxPrice = maximum === null || item.price <= maximum
    const matchesCondition =
      conditionFilter === 'All' ||
      (item.condition || '').toLowerCase() === conditionFilter.toLowerCase()

    return (
      available &&
      matchesCategory &&
      matchesSearch &&
      matchesMinPrice &&
      matchesMaxPrice &&
      matchesCondition
    )
  })

  const results = [...filteredResults].sort((a, b) => {
    if (sortBy === 'price-low') return a.price - b.price
    if (sortBy === 'price-high') return b.price - a.price

    return (
      new Date(b.createdAt || 0).getTime() -
      new Date(a.createdAt || 0).getTime()
    )
  })

  const clearFilters = () => {
    setQuery('')
    setMinPrice('')
    setMaxPrice('')
    setConditionFilter('All')
    setSortBy('newest')

    if (category !== 'All' || params.has('section')) {
      jump('browse')
    }
  }

  const requireLogin = () => {
    if (!user) {
      setMessage('Please log in first.')
      jump('login')
      return false
    }
    return true
  }

  const handleSignup = async (
    info: ProfileInfo,
    email: string,
    password: string
  ) => {
    const data = await api<{ student: Student }>('/api/register', {
      method: 'POST',
      body: JSON.stringify({
        full_name: info.name,
        email,
        password,
        phone: info.phone,
        hostel_room: info.room,
      }),
    })

    setUser(data.student)
    localStorage.setItem('hostelSwapUser', JSON.stringify(data.student))
    setMessage('Account created successfully. You are now logged in.')
    jump('browse')
  }

  const handleLogin = async (
    email: string,
    password: string,
    admin: boolean
  ) => {
    const data = await api<{ student: Student }>('/api/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })

    if (admin && data.student.role !== 'admin') {
      throw new Error('This account does not have admin access.')
    }

    if (!admin && data.student.role === 'admin') {
      throw new Error('Please use Admin login for this account.')
    }

    setUser(data.student)
    localStorage.setItem('hostelSwapUser', JSON.stringify(data.student))
    setMessage('Login successful!')
    jump(admin ? 'admin-dashboard' : 'browse')
  }

  const saveProduct = async (form: {
    name: string
    categoryId: number
    price: number
    details: string
    condition: string
    availabilityDate: string
    image?: string
  }) => {
    if (!requireLogin()) return

    if (editItem?.status === 'sold') {
      throw new Error('Sold items cannot be edited.')
    }

    const payload = {
      seller_id: user!.student_id,
      category_id: form.categoryId,
      product_name: form.name,
      description: form.details,
      price: form.price,
      availability_date: form.availabilityDate || null,
      condition: form.condition,
      image_url: form.image || null,
    }

    if (editItem?.productId) {
      await api(`/api/products/${editItem.productId}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      })
      setMessage('Your item has been updated.')
    } else {
      await api('/api/products', {
        method: 'POST',
        body: JSON.stringify(payload),
      })
      setMessage('Your item has been posted.')
    }

    await refreshData()
    jump('my-items')
  }

  const deleteProduct = async (item: Listing) => {
    if (!item.productId) return
    if (!window.confirm(`Delete "${item.name}"?`)) return

    try {
      await api(`/api/products/${item.productId}`, { method: 'DELETE' })
      await refreshData()
      setMessage('Product deleted successfully.')
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Could not delete product')
    }
  }

  const toggleSaved = async (item: Listing) => {
    if (!requireLogin() || !item.productId) return

    try {
      const existing = savedItems.find(
        saved => saved.productId === item.productId
      )

      if (existing?.savedId) {
        await api(`/api/saved-items/${existing.savedId}`, {
          method: 'DELETE',
        })
        setMessage('Removed from saved items.')
      } else {
        await api('/api/saved-items', {
          method: 'POST',
          body: JSON.stringify({
            student_id: user!.student_id,
            product_id: item.productId,
          }),
        })
        setMessage('Item saved successfully.')
      }

      await refreshUserData(user!.student_id)
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Could not update saved items')
    }
  }

  const sendRequest = async (item: Listing) => {
    if (item.status === 'sold') {
      setMessage('This item has already been sold.')
      return
    }

    if (!requireLogin() || !item.productId) return

    try {
      await api('/api/requests', {
        method: 'POST',
        body: JSON.stringify({
          product_id: item.productId,
          buyer_id: user!.student_id,
          message: 'I am interested in buying this item.',
        }),
      })

      setMessage('Your request has been sent to the seller.')
      await refreshUserData(user!.student_id)
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Could not send request')
    }
  }

  const updateRequest = async (
    requestId: number,
    status: 'accepted' | 'rejected'
  ) => {
    try {
      await api(`/api/requests/${requestId}`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      })

      setMessage(`Request ${status}.`)

      if (user) {
        await Promise.all([
          refreshUserData(user.student_id),
          refreshData(),
        ])
      }
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Could not update request')
    }
  }

  const updateProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!requireLogin()) return

    const data = new FormData(event.currentTarget)
    const info = {
      full_name: String(data.get('name')).trim(),
      phone: String(data.get('phone')).trim(),
      hostel_room: String(data.get('room')).trim(),
    }

    try {
      const result = await api<{ student: Student }>(
        `/api/students/${user!.student_id}`,
        {
          method: 'PUT',
          body: JSON.stringify(info),
        }
      )

      setUser(previous => {
        const updated = { ...previous!, ...result.student }
        localStorage.setItem('hostelSwapUser', JSON.stringify(updated))
        return updated
      })

      setMessage('Profile updated successfully.')
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Could not update profile')
    }
  }

  const markRead = async (notificationId: number) => {
    try {
      await api(`/api/notifications/${notificationId}/read`, {
        method: 'PUT',
      })
      if (user) await refreshUserData(user.student_id)
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Could not update notification')
    }
  }

  let content: ReactNode

  switch (page) {
    case 'home':
      content = (
        <>
          <div className="mt-5 lg:ml-[24.57%] lg:w-[61.55%]">
            <Photo
              src={asset('cbb97356821e1636.png')}
              alt="A hostel room"
              className="aspect-[794/398] w-full"
            />
          </div>

          <h2 className="mt-[17px] mb-5 font-display text-[32px]">
            Your room things deserve a second home
          </h2>

          <div className={stack}>
            <ActionLink to="browse">Browse items</ActionLink>
            <ActionLink to="sell">Sell an item</ActionLink>
          </div>

          <h2 className="mt-8 mb-5 font-display text-[32px]">Shop by category</h2>

          <div className="grid grid-cols-2 gap-5 md:grid-cols-3">
            {categories.map(value => (
              <ActionLink
                key={value}
                to={categoryRoute(value)}
                className={`${primary} min-h-24`}
              >
                {value}
              </ActionLink>
            ))}
          </div>

          <h2 className="mt-10 mb-5 font-display text-[32px]">Available items</h2>

          {items.filter(item => item.status === 'available' || !item.status).length ? (
            <ItemGrid
              items={items.filter(item => item.status === 'available' || !item.status)}
              from="home"
            />
          ) : (
            <p className={copy}>No available items have been posted yet.</p>
          )}
        </>
      )
      break

    case 'signup':
    case 'login':
    case 'admin-login':
      content = (
        <AccountForm
          key={page}
          mode={page}
          onSignup={handleSignup}
          onLogin={handleLogin}
        />
      )
      break

    case 'browse':
      content = params.get('section') === 'categories' ? (
        <>
          <h2 className="mb-5 font-display text-[28px]">Shop by category</h2>
          <div className="grid grid-cols-2 gap-5 md:grid-cols-3">
            {categories.map(value => (
              <ActionLink
                key={value}
                to={categoryRoute(value)}
                className={`${primary} min-h-28`}
              >
                {value}
              </ActionLink>
            ))}
          </div>
          <div className="mt-8">
            <ActionLink to="browse" className={secondary}>View all products</ActionLink>
          </div>
        </>
      ) : (
        <>
          <div className="mb-6 grid max-w-[1000px] gap-4 rounded-2xl bg-[#f0e7e0] p-5">
            <div>
              <h2 className="font-action text-lg font-bold">Find what you need</h2>
              <p className="mt-1 text-sm text-muted">
                Search and narrow down available hostel items.
              </p>
            </div>

            <Field
              label="Search by item name or description"
              type="search"
              value={query}
              onChange={event => setQuery(event.target.value)}
            />

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <label className="grid gap-2 text-sm font-semibold">
                Category
                <select
                  className={`${field} appearance-none`}
                  value={category}
                  onChange={event => {
                    const value = event.target.value
                    jump(value === 'All' ? 'browse' : `browse?category=${encodeURIComponent(value)}`)
                  }}
                >
                  <option value="All">All categories</option>
                  {categories.map(value => (
                    <option key={value} value={value}>{value}</option>
                  ))}
                </select>
              </label>

              <label className="grid gap-2 text-sm font-semibold">
                Condition
                <select
                  className={`${field} appearance-none`}
                  value={conditionFilter}
                  onChange={event => setConditionFilter(event.target.value)}
                >
                  <option value="All">All conditions</option>
                  <option value="New">New</option>
                  <option value="Like New">Like New</option>
                  <option value="Good">Good</option>
                  <option value="Fair">Fair</option>
                  <option value="Used">Used</option>
                </select>
              </label>

              <label className="grid gap-2 text-sm font-semibold">
                Sort products
                <select
                  className={`${field} appearance-none`}
                  value={sortBy}
                  onChange={event => setSortBy(event.target.value)}
                >
                  <option value="newest">Newest first</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                </select>
              </label>

              <label className="grid gap-2 text-sm font-semibold">
                Minimum price (PKR)
                <input
                  className={field}
                  type="number"
                  min="0"
                  placeholder="No minimum"
                  value={minPrice}
                  onChange={event => setMinPrice(event.target.value)}
                />
              </label>

              <label className="grid gap-2 text-sm font-semibold">
                Maximum price (PKR)
                <input
                  className={field}
                  type="number"
                  min="0"
                  placeholder="No maximum"
                  value={maxPrice}
                  onChange={event => setMaxPrice(event.target.value)}
                />
              </label>

              <div className="flex items-end">
                <button
                  type="button"
                  className={secondary}
                  onClick={clearFilters}
                >
                  Clear all filters
                </button>
              </div>
            </div>
          </div>

          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted">
              {results.length} {results.length === 1 ? 'item' : 'items'} found
            </p>
            {(query || minPrice || maxPrice || conditionFilter !== 'All' || category !== 'All') && (
              <button
                type="button"
                className="text-sm font-bold underline"
                onClick={clearFilters}
              >
                Reset search and filters
              </button>
            )}
          </div>

          {results.length ? (
            <ItemGrid items={results} from="browse" />
          ) : (
            <div className="grid max-w-[600px] gap-3 rounded-2xl bg-white p-6">
              <h2 className="font-action text-lg font-bold">No matching items found</h2>
              <p className="text-sm text-muted">
                Try changing your search, price range, category or condition.
              </p>
              <button
                type="button"
                className={secondary}
                onClick={clearFilters}
              >
                Clear all filters
              </button>
            </div>
          )}
        </>
      )
      break

    case 'sell':
      content = editItem?.status === 'sold' ? (
        <div className={stack}>
          <p className={copy}>This item has already been sold and cannot be edited.</p>
          <ActionLink to="my-items">Back to my items</ActionLink>
        </div>
      ) : (
        <SellForm
          key={editItem?.id || 'new'}
          item={editItem}
          categories={categories}
          categoryRecords={apiCategories}
          onSave={saveProduct}
        />
      )
      break

    case 'my-items':
      content = (
        <>
          {ownedItems.length ? (
            <ItemGrid items={ownedItems} from="my-items" onDelete={deleteProduct} />
          ) : (
            <p className={`${copy} mb-5`}>You have not posted any items yet.</p>
          )}

          <div className={`${stack} mt-5`}>
            <ActionLink to="sell">Sell an item</ActionLink>
          </div>
        </>
      )
      break

    case 'saved':
      content = savedItems.length ? (
        <ItemGrid items={savedItems} from="saved" />
      ) : (
        <div className={stack}>
          <p className={copy}>You have no saved items yet.</p>
          <ActionLink to="browse">Browse items</ActionLink>
        </div>
      )
      break

    case 'details':
      content = listing ? (
        <div className={stack}>
          <Photo
            alt={listing.name}
            src={listing.image}
            className="aspect-[278/270] w-full max-w-[360px]"
          />

          <h2 className={copy}>{listing.name}</h2>
          <p className={copy}>{price(listing.price)} · {listing.category}</p>

          <p
            className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-bold ${
              listing.status === 'sold'
                ? 'bg-[#f4dddd] text-[#8b2929]'
                : 'bg-[#e2efe3] text-[#286333]'
            }`}
          >
            {listing.status === 'sold' ? 'Sold' : 'Available'}
          </p>

          <p className="text-[15px] text-muted">{listing.details}</p>

          {listing.condition && (
            <p className="text-[15px] text-muted">Condition: {listing.condition}</p>
          )}

          {listing.sellerName && (
            <p className="text-[15px] text-muted">Seller: {listing.sellerName}</p>
          )}

          {listing.availabilityDate && (
            <p className="text-[15px] text-muted">
              Available from: {new Date(listing.availabilityDate).toLocaleDateString('en-PK')}
            </p>
          )}

          {Number(listing.sellerId) !== Number(user?.student_id) && (
            <>
              <button
                type="button"
                className={primary}
                onClick={() => toggleSaved(listing)}
              >
                {savedItems.some(item => item.productId === listing.productId)
                  ? 'Remove from saved items'
                  : 'Save item'}
              </button>

              {listing.status === 'sold' ? (
                <p className="rounded-xl bg-[#f4dddd] p-4 text-center text-sm font-bold text-[#8b2929]">
                  This item has already been sold.
                </p>
              ) : (
                <button
                  type="button"
                  className={secondary}
                  onClick={() => sendRequest(listing)}
                >
                  Send purchase request
                </button>
              )}

              <form
                className="mt-3 grid gap-3 rounded-2xl bg-[#f0e7e0] p-4"
                onSubmit={event => {
                  event.preventDefault()
                  if (listing.productId) reportProduct(listing.productId)
                }}
              >
                <h3 className="font-action font-bold">Report this product</h3>
                <select
                  className={`${field} appearance-none`}
                  value={reportReason}
                  onChange={event => setReportReason(event.target.value)}
                >
                  <option>Inappropriate content</option>
                  <option>Incorrect information</option>
                  <option>Suspicious or misleading listing</option>
                  <option>Prohibited item</option>
                  <option>Other</option>
                </select>
                <textarea
                  className={`${field} py-3`}
                  rows={3}
                  maxLength={500}
                  placeholder="Additional details (optional)"
                  value={reportDescription}
                  onChange={event => setReportDescription(event.target.value)}
                />
                <button className={secondary} disabled={reporting}>
                  {reporting ? 'Submitting...' : 'Submit report'}
                </button>
              </form>
            </>
          )}

          {Number(listing.sellerId) === Number(user?.student_id) && (
            listing.status === 'sold' ? (
              <p className="rounded-xl bg-[#f4dddd] p-4 text-center text-sm font-bold text-[#8b2929]">
                This item is sold. Editing is disabled.
              </p>
            ) : (
              <ActionLink to={`sell?edit=${listing.id}`}>Edit item</ActionLink>
            )
          )}

          <ActionLink to="browse" className={secondary}>Back to browse</ActionLink>
        </div>
      ) : (
        <div className={stack}>
          <p className={copy}>This item is unavailable.</p>
          <ActionLink to="browse">Back to browse</ActionLink>
        </div>
      )
      break

    case 'requests':
      content = user ? (
        requests.length ? (
          <div className="grid max-w-[800px] gap-4">
            {requests.map(request => {
              const isSeller = Number(request.seller_id) === Number(user.student_id)

              return (
                <article key={request.request_id} className="rounded-2xl bg-white p-5">
                  <h2 className="font-action text-lg font-bold">{request.product_name}</h2>

                  <p className="mt-2 text-sm text-muted">
                    {isSeller
                      ? `Buyer: ${request.buyer_name}`
                      : `Seller: ${request.seller_name}`}
                  </p>

                  {request.message && <p className="mt-2">{request.message}</p>}

                  <p className="mt-2 text-sm">
                    Status: <span className="font-bold">{request.status}</span>
                  </p>

                  <p className="mt-2 text-xs text-muted">
                    Requested on: {new Date(request.created_at).toLocaleString('en-PK')}
                  </p>

                  {isSeller && request.status === 'pending' && (
                    <div className="mt-4 grid gap-2 sm:grid-cols-2">
                      <button
                        type="button"
                        className={primary}
                        onClick={() => updateRequest(request.request_id, 'accepted')}
                      >
                        Accept
                      </button>

                      <button
                        type="button"
                        className={secondary}
                        onClick={() => updateRequest(request.request_id, 'rejected')}
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        ) : (
          <div className={stack}>
            <p className={copy}>You do not have any requests yet.</p>
            <ActionLink to="browse">Browse items</ActionLink>
          </div>
        )
      ) : (
        <div className={stack}>
          <p className={copy}>Please log in to view your requests.</p>
          <ActionLink to="login">Log in</ActionLink>
        </div>
      )
      break

    case 'notifications':
      content = notifications.length ? (
        <div className="grid max-w-[800px] gap-3">
          {notifications.map(notification => (
            <article key={notification.notification_id} className="rounded-2xl bg-white p-5">
              <h2 className="font-action font-bold">{notification.title}</h2>
              <p className="mt-2">{notification.message}</p>
              <p className="mt-2 text-sm text-muted">
                {new Date(notification.created_at).toLocaleString('en-PK')}
              </p>
              {!notification.is_read && (
                <button
                  className={`${secondary} mt-3`}
                  onClick={() => markRead(notification.notification_id)}
                >
                  Mark as read
                </button>
              )}
            </article>
          ))}
        </div>
      ) : (
        <p className={copy}>You have no notifications.</p>
      )
      break

    case 'profile':
      content = user ? (
        <form className={stack} onSubmit={updateProfile}>
          <ProfileFields profile={profile} />
          <p className="text-sm text-muted">Email: {user.email}</p>
          <button className={primary}>Save profile</button>
          <ActionLink to="my-items">My items</ActionLink>
          <ActionLink to="requests">My requests</ActionLink>
          <ActionLink to="saved">Saved items</ActionLink>
          <ActionLink to="notifications">Notifications</ActionLink>
          <button
            type="button"
            className={secondary}
            onClick={() => {
              localStorage.removeItem('hostelSwapUser')
              setUser(null)
              setMessage('You have logged out.')
              jump('home')
            }}
          >
            Log out
          </button>
        </form>
      ) : (
        <div className={stack}>
          <p className={copy}>Please log in to view your profile.</p>
          <ActionLink to="login">Log in</ActionLink>
        </div>
      )
      break

    case 'admin-dashboard':
      content = user?.role === 'admin' ? (
        <div className="grid max-w-[1000px] gap-5">
          <p className={copy}>Admin account: {user.full_name}</p>

          {adminStats ? (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {[
                ['Total students', adminStats.total_students],
                ['Total products', adminStats.total_products],
                ['Available products', adminStats.available_products],
                ['Sold products', adminStats.sold_products],
                ['Pending requests', adminStats.pending_requests],
                ['Categories', adminStats.total_categories],
                ['Pending reports', adminStats.pending_reports],
                ['Resolved reports', adminStats.resolved_reports],
              ].map(([label, value]) => (
                <article key={label} className="rounded-2xl bg-white p-5">
                  <p className="text-sm text-muted">{label}</p>
                  <p className="mt-2 font-display text-3xl">{value}</p>
                </article>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted">Statistics are not available yet.</p>
          )}

          <button
            type="button"
            className={secondary}
            onClick={refreshAdminStats}
          >
            Refresh statistics
          </button>

          <ActionLink to="manage-users">Manage users</ActionLink>
          <ActionLink to="manage-products">Manage products</ActionLink>
          <ActionLink to="manage-categories">Manage categories</ActionLink>
          <ActionLink to="manage-complaints">Manage reports and complaints</ActionLink>
        </div>
      ) : (
        <div className={stack}>
          <p className={copy}>Admin access is required.</p>
          <ActionLink to="admin-login">Admin login</ActionLink>
        </div>
      )
      break

    case 'manage-users':
      content = user?.role === 'admin' ? (
        <div className="grid max-w-[900px] gap-4">
          <button
            type="button"
            className={secondary}
            onClick={refreshAdminStudents}
            disabled={adminLoading}
          >
            {adminLoading ? 'Loading...' : 'Refresh student list'}
          </button>

          {adminStudents.length === 0 && !adminLoading && (
            <p className={copy}>No students found. Click Refresh student list.</p>
          )}

          {adminStudents.map(student => (
            <article
              key={student.student_id}
              className="rounded-2xl bg-white p-5"
            >
              <h2 className="font-action text-lg font-bold">{student.full_name}</h2>
              <p className="mt-2 text-sm text-muted">Email: {student.email}</p>
              <p className="mt-1 text-sm text-muted">Phone: {student.phone || 'Not provided'}</p>
              <p className="mt-1 text-sm text-muted">Hostel room: {student.hostel_room || 'Not provided'}</p>
              <p className="mt-2 text-sm">Role: {student.role}</p>
              <p className="mt-1 text-sm">Verification: {student.is_verified ? 'Verified' : 'Unverified'}</p>
              <p className="mt-1 text-sm">Account status: {student.is_blocked ? 'Blocked' : 'Active'}</p>

              {student.student_id !== user.student_id && (
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {!student.is_verified && (
                    <button
                      type="button"
                      className={primary}
                      disabled={adminLoading}
                      onClick={() => updateStudentStatus(student.student_id, 'verify')}
                    >
                      Verify student
                    </button>
                  )}

                  {student.is_blocked ? (
                    <button
                      type="button"
                      className={primary}
                      disabled={adminLoading}
                      onClick={() => updateStudentStatus(student.student_id, 'unblock')}
                    >
                      Unblock student
                    </button>
                  ) : (
                    <button
                      type="button"
                      className={secondary}
                      disabled={adminLoading}
                      onClick={() => updateStudentStatus(student.student_id, 'block')}
                    >
                      Block student
                    </button>
                  )}
                </div>
              )}
            </article>
          ))}

          <ActionLink to="admin-dashboard" className={secondary}>Back to dashboard</ActionLink>
        </div>
      ) : (
        <div className={stack}>
          <p className={copy}>Admin access is required.</p>
          <ActionLink to="admin-login">Admin login</ActionLink>
        </div>
      )
      break

    case 'manage-products':
      content = user?.role === 'admin' ? (
        <div className="grid max-w-[1100px] gap-4">
          <button type="button" className={secondary} onClick={refreshAdminProducts}>
            Refresh products
          </button>

          {adminProducts.length === 0 ? (
            <p className={copy}>No products found.</p>
          ) : (
            adminProducts.map(product => (
              <article key={product.product_id} className="grid gap-3 rounded-2xl bg-white p-5 sm:grid-cols-[150px_1fr]">
                <Photo
                  src={product.image_url || undefined}
                  alt={product.product_name}
                  className="aspect-square w-full rounded-xl"
                />
                <div className="grid content-start gap-2">
                  <h2 className="font-action text-lg font-bold">{product.product_name}</h2>
                  <p className="text-sm text-muted">{price(Number(product.price))}</p>
                  <p className="text-sm text-muted">Category: {product.category_name}</p>
                  <p className="text-sm text-muted">Seller: {product.seller_name}</p>
                  <p className="text-sm">Status: {product.status || 'Available'}</p>
                  <button
                    type="button"
                    className={secondary}
                    onClick={() => deleteAdminProduct(product.product_id)}
                  >
                    Remove product
                  </button>
                </div>
              </article>
            ))
          )}

          <ActionLink to="admin-dashboard" className={secondary}>Back to dashboard</ActionLink>
        </div>
      ) : (
        <div className={stack}>
          <p className={copy}>Admin access is required.</p>
          <ActionLink to="admin-login">Admin login</ActionLink>
        </div>
      )
      break

    case 'manage-categories':
      content = user?.role === 'admin' ? (
        <div className="grid max-w-[700px] gap-4">
          <form className="grid gap-3 rounded-2xl bg-white p-5" onSubmit={addCategory}>
            <h2 className="font-action font-bold">Add a category</h2>
            <input
              className={field}
              value={newCategory}
              onChange={event => setNewCategory(event.target.value)}
              placeholder="New category name"
              maxLength={60}
              required
            />
            <button className={primary}>Add category</button>
          </form>

          {apiCategories.map(category => (
            <article key={category.category_id} className="grid gap-3 rounded-2xl bg-white p-4 sm:grid-cols-[1fr_auto]">
              {editingCategory === category.category_id ? (
                <>
                  <input
                    className={field}
                    value={editingCategoryName}
                    onChange={event => setEditingCategoryName(event.target.value)}
                    maxLength={60}
                  />
                  <div className="grid gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      className={primary}
                      onClick={() => saveCategory(category.category_id)}
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      className={secondary}
                      onClick={() => {
                        setEditingCategory(null)
                        setEditingCategoryName('')
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p className="self-center font-semibold">{category.category_name}</p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      className={secondary}
                      onClick={() => {
                        setEditingCategory(category.category_id)
                        setEditingCategoryName(category.category_name)
                      }}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className={secondary}
                      onClick={() => deleteCategory(category.category_id, category.category_name)}
                    >
                      Delete
                    </button>
                  </div>
                </>
              )}
            </article>
          ))}

          <ActionLink to="admin-dashboard" className={secondary}>Back to dashboard</ActionLink>
        </div>
      ) : (
        <div className={stack}>
          <p className={copy}>Admin access is required.</p>
          <ActionLink to="admin-login">Admin login</ActionLink>
        </div>
      )
      break

    case 'manage-complaints':
      content = user?.role === 'admin' ? (
        <div className="grid max-w-[900px] gap-4">
          <button type="button" className={secondary} onClick={refreshReports}>
            Refresh reports
          </button>

          {reports.length === 0 ? (
            <p className={copy}>There are no product reports yet.</p>
          ) : (
            reports.map(report => (
              <article key={report.report_id} className="grid gap-2 rounded-2xl bg-white p-5">
                <h2 className="font-action text-lg font-bold">{report.product_name}</h2>
                <p className="text-sm text-muted">Reported by: {report.reporter_name}</p>
                <p className="text-sm text-muted">Seller: {report.seller_name}</p>
                <p className="text-sm">Reason: {report.reason}</p>
                {(report.details || report.description) && (
                  <p className="text-sm">{report.details || report.description}</p>
                )}
                <p className="text-sm">Status: <strong>{report.status}</strong></p>
                <p className="text-xs text-muted">
                  Submitted: {new Date(report.created_at).toLocaleString('en-PK')}
                </p>

                {report.status === 'pending' && (
                  <button
                    type="button"
                    className={primary}
                    onClick={() => resolveReport(report.report_id)}
                  >
                    Mark as resolved
                  </button>
                )}
              </article>
            ))
          )}

          <ActionLink to="admin-dashboard" className={secondary}>Back to dashboard</ActionLink>
        </div>
      ) : (
        <div className={stack}>
          <p className={copy}>Admin access is required.</p>
          <ActionLink to="admin-login">Admin login</ActionLink>
        </div>
      )
      break

    case 'payment-history':
      content = (
        <div className={stack}>
          <p className={copy}>No payments have been recorded.</p>
          <ActionLink to="profile">Back to profile</ActionLink>
        </div>
      )
      break

    case 'forgot-password':
      content = (
        <div className={stack}>
          <p className={copy}>Password reset emails are not configured yet.</p>
          <ActionLink to="login">Back to login</ActionLink>
        </div>
      )
      break

    case 'how-it-works':
      content = (
        <div className={stack}>
          <p className={copy}>
            Browse items posted by hostel students, save listings you like,
            and send a request to the seller. You can also post items you no
            longer need and manage requests from your account.
          </p>
          <ActionLink to="browse">Browse items</ActionLink>
          <ActionLink to="sell">Sell an item</ActionLink>
        </div>
      )
      break
  }

  return (
    <div className="min-h-dvh bg-paper text-ink">
      <Header page={page} params={params} user={user} />

      <main
        ref={main}
        className={`relative mx-auto max-w-[1440px] px-gutter pt-8 pb-8 ${
          page === 'browse' ? 'min-[1350px]:pr-[65px]' : ''
        }`}
      >
        {page !== 'home' && (
          <h1
            tabIndex={-1}
            className="mb-6 font-display text-[clamp(38px,5vw,48px)] leading-[64px]"
          >
            {page === 'details' && listing
              ? listing.name
              : page === 'browse' && params.get('section') === 'categories'
                ? 'Categories'
                : titles[page]}
          </h1>
        )}

        {message && (
          <div
            role="status"
            className="mb-5 max-w-[600px] rounded-xl bg-white p-4 text-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <span>{message}</span>
              <button
                type="button"
                className="font-bold"
                onClick={() => setMessage('')}
                aria-label="Dismiss message"
              >
                ×
              </button>
            </div>
          </div>
        )}

        {content}
      </main>
    </div>
  )
}