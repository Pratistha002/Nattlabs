import { FALLBACK_PAGES, FALLBACK_TESTIMONIALS, type PageContent, type Testimonial } from '../data/content'

const API_BASE = import.meta.env.VITE_API_URL ?? ''

async function getJson<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${API_BASE}${path}`)
    if (!res.ok) return null
    return (await res.json()) as T
  } catch {
    return null
  }
}

export async function fetchTestimonials(): Promise<Testimonial[]> {
  const data = await getJson<Testimonial[]>('/api/testimonials')
  if (data && Array.isArray(data) && data.length) {
    return [...data].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
  }
  return FALLBACK_TESTIMONIALS
}

/** Section photos when Mongo was seeded without imageUrl (matched by heading). */
const SECTION_IMAGE_URLS: Record<string, Record<string, string>> = {
  transformation: {
    'Learning and Development: Pioneering Innovation in Education': '/img/subpage/transformation1.png',
    'Talent Empowerment: Cultivating Excellence in Every Individual': '/img/subpage/trans2.jpg',
    'Fusion of Theory and Lab: Bridging the Gap Between Knowledge and Implementation':
      '/img/subpage/trans3.png',
    'Training Model: Fostering Meaningful Connections Through Dynamic Learning Experiences':
      '/img/subpage/trans4.png',
  },
  solution: {
    'Resource Acquisition': '/img/subpage/solution1.jpg',
    'Transformative Learning & Development': '/img/subpage/solution2.jpg',
    Deployment: '/img/subpage/solution3.jpg',
  },
  services: {
    'Role-Ready Freshers': '/img/subpage/services1.png',
    'Our Service Portfolio': '/img/subpage/services1.png',
  },
  industries: {
    'IT Industry': '/img/subpage/industries1.png',
    'Industry Focus': '/img/subpage/industries1.png',
  },
  values: {
    Honesty: '/img/subpage/value1.png',
  },
  about: {
    'The Leadership Behind Us': '/img/subpage/Founder-CEO.png',
  },
}

function withSectionImages(page: PageContent): PageContent {
  const byHeading = SECTION_IMAGE_URLS[page.slug]
  const fallback = FALLBACK_PAGES[page.slug]
  if (!byHeading && !fallback) return page

  return {
    ...page,
    sections: page.sections.map((section) => {
      if (section.imageUrl) return section
      const fromMap = section.heading ? byHeading?.[section.heading] : undefined
      if (fromMap) return { ...section, imageUrl: fromMap }
      const fromFallback = fallback?.sections.find(
        (s) => s.heading && s.heading === section.heading && s.imageUrl,
      )?.imageUrl
      return fromFallback ? { ...section, imageUrl: fromFallback } : section
    }),
  }
}

export async function fetchPage(slug: string): Promise<PageContent> {
  const data = await getJson<PageContent>(`/api/pages/${slug}`)
  if (data?.slug) return withSectionImages(data)
  return (
    FALLBACK_PAGES[slug] ?? {
      slug,
      title: slug,
      summary: '',
      pillars: [],
      sections: [],
    }
  )
}

export async function submitContact(payload: {
  name: string
  email: string
  phone?: string
  message: string
}): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (!res.ok) {
      const text = await res.text()
      try {
        const data = JSON.parse(text) as { error?: string; message?: string }
        return { ok: false, error: data.error || data.message || 'Unable to send message right now.' }
      } catch {
        return { ok: false, error: text || 'Unable to send message right now.' }
      }
    }
    return { ok: true }
  } catch {
    return {
      ok: false,
      error: 'Backend is offline. Email us at support@nattlabs.com meanwhile.',
    }
  }
}
