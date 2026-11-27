const emptyArrayItemTemplates = {
  achievementDetails: {
    title: '',
    subtitle: '',
    organization: '',
    date: '',
    type: '',
    icon: '',
    images: [{ src: '', alt: '' }],
    description: '',
    highlights: [''],
    technologies: [''],
  },
  architecture: { title: '', text: '' },
  challenges: { challenge: '', solution: '' },
  certifications: {
    name: '',
    provider: '',
    date: '',
    description: '',
    image: '',
    downloadFile: '',
    verificationUrl: '',
  },
  education: {
    qualification: '',
    institution: '',
    period: '',
    result: '',
    description: '',
  },
  experience: {
    company: '',
    role: '',
    location: '',
    period: '',
    details: [''],
    technologies: [''],
  },
  interests: { title: '', description: '', icon: '' },
  languages: {
    name: '',
    shortName: '',
    level: '',
    description: '',
    proficiency: 0,
  },
  summaryStats: { label: '', value: '', icon: '' },
}

const hiddenFieldNames = new Set(['icon', 'shortName'])

const fieldLabels = {
  achievementDetails: 'Achievements',
  about: 'About me',
  architecture: 'How it works',
  backend: 'Back-end development',
  challenges: 'Challenges and solutions',
  certifications: 'Certificates and courses',
  category: 'Type of project',
  company: 'Company or organization',
  currentStatus: 'Availability or status',
  date: 'Date',
  databaseAndStorage: 'Databases and storage',
  details: 'Highlights and responsibilities',
  developmentPractices: 'Development practices',
  education: 'Education',
  email: 'Email address',
  experience: 'Work experience',
  features: 'Main features',
  frontend: 'Front-end development',
  fullName: 'Full name',
  github: 'GitHub profile',
  githubUrl: 'Source code link',
  institution: 'School or institution',
  image: 'Image link',
  images: 'Image labels',
  qualification: 'Qualification or course',
  interests: 'Interests',
  languages: 'Programming languages',
  linkedin: 'LinkedIn profile',
  liveUrl: 'Live project link',
  location: 'City or location',
  machineLearning: 'AI and machine learning',
  objective: 'Introduction',
  occupation: 'Job title',
  outcomes: 'Results and what you learned',
  overview: 'What the project does',
  phone: 'Phone number',
  portfolio: 'Portfolio website',
  preferredName: 'Name to display',
  profileImage: 'Profile photo',
  proficiency: 'Comfort level (0-100)',
  period: 'Dates',
  provider: 'Provider',
  result: 'Grade or result',
  role: 'Your role',
  resumeUrl: 'Resume link',
  sidebarBehavior: 'Desktop sidebar display style',
  src: 'Image link',
  skills: 'Skills',
  stack: 'Technologies used',
  subtitle: 'Short description',
  softSkills: 'People skills',
  summaryStats: 'At a glance',
  technologies: 'Technologies used',
  title: 'Name or title',
  tools: 'Tools and platforms',
  verificationUrl: 'Certificate verification link',
  value: 'Value',
  year: 'Year',
  alt: 'Image description',
}

const fieldDescriptions = {
  currentStatus: 'For example: Open to work, Freelancing, or Currently employed.',
  objective: 'A short introduction visitors will see on your home page.',
  profileImage: 'Add a clear profile photo. You can upload one or paste an image link.',
  resumeUrl: 'Paste a link to your resume, such as a Cloudinary or Google Drive link.',
  skills: 'Add each skill as a separate item. Empty entries will not be shown.',
}

const fieldPlaceholders = {
  currentStatus: 'e.g. Open to work',
  email: 'you@example.com',
  github: 'https://github.com/your-name',
  linkedin: 'https://linkedin.com/in/your-name',
  objective: 'Write a short introduction about yourself',
  phone: '+1 555 123 4567',
  portfolio: 'https://your-portfolio.com',
  resumeUrl: 'https://...',
}

export function humanizeFieldName(value) {
  if (fieldLabels[value]) return fieldLabels[value]

  return value
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\burl\b/gi, 'link')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function cloneValue(value) {
  if (Array.isArray(value)) {
    return value.map(cloneValue)
  }

  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, cloneValue(item)]),
    )
  }

  return value
}

function isLongText(fieldName, value) {
  return (
    value.length > 100 ||
    /(about|bio|description|details|overview|objective|summary|text|solution|highlights)/i.test(
      fieldName,
    )
  )
}

function FormField({
  fieldName,
  label,
  value,
  onChange,
  onUploadImage,
  isUploading,
}) {
  if (Array.isArray(value)) {
    const template =
      value[0] ?? emptyArrayItemTemplates[fieldName] ?? ''

    return (
      <fieldset className="admin-fieldset admin-array-field">
        <legend>{label}</legend>
        {fieldDescriptions[fieldName] && (
          <p className="admin-field-help">{fieldDescriptions[fieldName]}</p>
        )}
        <div className="admin-array-items">
          {value.map((item, index) => (
            <div className="admin-array-item" key={`${fieldName}-${index}`}>
              <FormField
                fieldName={fieldName}
                label={`${label} ${index + 1}`}
                value={item}
                onChange={(nextItem) => {
                  const nextValue = [...value]
                  nextValue[index] = nextItem
                  onChange(nextValue)
                }}
                onUploadImage={onUploadImage}
                isUploading={isUploading}
              />
              <button
                className="admin-remove-button"
                type="button"
                onClick={() => onChange(value.filter((_, itemIndex) => itemIndex !== index))}
              >
                Remove entry
              </button>
            </div>
          ))}
        </div>
        <button
          className="admin-button"
          type="button"
          onClick={() => onChange([...value, cloneValue(template)])}
        >
          Add another
        </button>
      </fieldset>
    )
  }

  if (value && typeof value === 'object') {
    const fields = Object.entries(value)

    if (
      fieldName === 'identity' &&
      !Object.prototype.hasOwnProperty.call(value, 'sidebarBehavior')
    ) {
      fields.push(['sidebarBehavior', 'mini'])
    }

    return (
      <fieldset className="admin-fieldset">
        <legend>{label}</legend>
        {fieldDescriptions[fieldName] && (
          <p className="admin-field-help">{fieldDescriptions[fieldName]}</p>
        )}
        <div className="admin-field-grid">
          {fields
            .filter(([childKey]) => !hiddenFieldNames.has(childKey))
            .map(([childKey, childValue]) => (
            <FormField
              key={childKey}
              fieldName={childKey}
              label={humanizeFieldName(childKey)}
              value={childValue}
              onChange={(nextValue) => onChange({ ...value, [childKey]: nextValue })}
              onUploadImage={onUploadImage}
              isUploading={isUploading}
            />
          ))}
        </div>
      </fieldset>
    )
  }

  if (fieldName === 'sidebarBehavior') {
    return (
      <div className="admin-control">
        <label>
          <span>{label}</span>
          <small className="admin-field-help">
            Controls how the portfolio navigation sidebar behaves for desktop visitors.
          </small>
          <select
            value={value || 'mini'}
            onChange={(event) => onChange(event.target.value)}
          >
            <option value="mini">
              Icons only (Mini bar expands when cursor hovers)
            </option>
            <option value="hidden">
              Fully hidden (Sidebar appears only when hovering near left edge)
            </option>
            <option value="static">
              Always visible (Static full sidebar, no collapse or hover shifts)
            </option>
          </select>
        </label>
      </div>
    )
  }

  if (typeof value === 'boolean') {
    return (
      <label className="admin-checkbox-field">
        <input
          checked={value}
          type="checkbox"
          onChange={(event) => onChange(event.target.checked)}
        />
        {label}
      </label>
    )
  }

  const isMediaField = /(image|photo|avatar|logo|thumbnail|cover|^src$)/i.test(
    fieldName,
  )
  const isTextArea = typeof value === 'string' && isLongText(fieldName, value)
  const inputType =
    typeof value === 'number'
      ? 'number'
      : /email/i.test(fieldName)
        ? 'email'
        : /phone|telephone/i.test(fieldName)
          ? 'tel'
          : /url|link|website|github|linkedin/i.test(fieldName)
            ? 'url'
            : 'text'

  return (
    <div className="admin-control">
      <label>
        <span>{label}</span>
        {fieldDescriptions[fieldName] && (
          <small className="admin-field-help">{fieldDescriptions[fieldName]}</small>
        )}
        {isTextArea ? (
          <textarea
            rows={4}
            value={value}
            placeholder={fieldPlaceholders[fieldName] || ''}
            onChange={(event) => onChange(event.target.value)}
          />
        ) : (
          <input
            type={inputType}
            value={value ?? ''}
            placeholder={fieldPlaceholders[fieldName] || ''}
            onChange={(event) => {
              const nextValue =
                typeof value === 'number'
                  ? Number(event.target.value)
                  : event.target.value
              onChange(nextValue)
            }}
          />
        )}
      </label>
      {isMediaField && (
        <span className="admin-media-control">
          {value && (
            <a
              className="admin-current-media"
              href={value}
              target="_blank"
              rel="noreferrer"
            >
              View current image
            </a>
          )}
          <label className="admin-button admin-upload-button">
            {isUploading ? 'Uploading…' : 'Upload image'}
            <input
              accept="image/*"
              type="file"
              disabled={isUploading}
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) onUploadImage(file, onChange)
                event.target.value = ''
              }}
            />
          </label>
        </span>
      )}
    </div>
  )
}

export default function AdminFields({
  fieldName,
  label,
  value,
  onChange,
  onUploadImage,
  isUploading,
}) {
  return (
    <FormField
      fieldName={fieldName}
      label={label}
      value={value}
      onChange={onChange}
      onUploadImage={onUploadImage}
      isUploading={isUploading}
    />
  )
}
