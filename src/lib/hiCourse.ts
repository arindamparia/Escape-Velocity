// Maps Escape Velocity design IDs to Hello Interview's newer 59-lesson System Design Course
// so HI-backed designs go straight to Guided Practice / Course lessons without duplicating the 6-step loop.

export interface HiCourseInfo {
  unit: string
  unitTitle: string
  practiceUrl?: string
  reviewUrl?: string
  courseUrl: string
}

const HI = 'https://www.hellointerview.com/learn/courses/system-design'

export const HI_COURSE_BY_DESIGN: Record<string, HiCourseInfo> = {
  bitly: {
    unit: '04',
    unitTitle: 'Scaling Reads',
    practiceUrl: `${HI}/practice/scaling-reads/bitly`,
    reviewUrl: `${HI}/lesson/scaling-reads/review-bitly`,
    courseUrl: `${HI}/lesson/scaling-reads/review-bitly`,
  },
  'ad-click-aggregator': {
    unit: '05',
    unitTitle: 'Scaling Writes',
    practiceUrl: `${HI}/practice/scaling-writes/ad-click-aggregator`,
    reviewUrl: `${HI}/lesson/scaling-writes/review-ad-click-aggregator`,
    courseUrl: `${HI}/lesson/scaling-writes/review-ad-click-aggregator`,
  },
  'fb-live-comments': {
    unit: '06',
    unitTitle: 'Real-time Updates',
    practiceUrl: `${HI}/practice/realtime-updates/fb-live-comments`,
    reviewUrl: `${HI}/lesson/realtime-updates/review-fb-live-comments`,
    courseUrl: `${HI}/lesson/realtime-updates/review-fb-live-comments`,
  },
  whatsapp: {
    unit: '06',
    unitTitle: 'Real-time Updates',
    courseUrl: `${HI}/lesson/realtime-updates/whatsapp`,
  },
  ticketmaster: {
    unit: '07',
    unitTitle: 'Dealing with Contention',
    practiceUrl: `${HI}/practice/contention/ticketmaster`,
    reviewUrl: `${HI}/lesson/contention/review-ticketmaster`,
    courseUrl: `${HI}/lesson/contention/review-ticketmaster`,
  },
  'online-auction': {
    unit: '07',
    unitTitle: 'Dealing with Contention',
    courseUrl: `${HI}/lesson/contention/online-auction`,
  },
  'notification-system': {
    unit: '08',
    unitTitle: 'Multi-step Processes',
    practiceUrl: `${HI}/practice/multi-step-processes/notification-system`,
    courseUrl: `${HI}/practice/multi-step-processes/notification-system`,
  },
  'payment-system': {
    unit: '08',
    unitTitle: 'Multi-step Processes',
    courseUrl: `${HI}/lesson/multi-step-processes/payment-system`,
  },
  dropbox: {
    unit: '09',
    unitTitle: 'Handling Large Blobs',
    practiceUrl: `${HI}/practice/large-blobs/dropbox`,
    reviewUrl: `${HI}/lesson/large-blobs/review-dropbox`,
    courseUrl: `${HI}/lesson/large-blobs/review-dropbox`,
  },
  youtube: {
    unit: '09',
    unitTitle: 'Handling Large Blobs',
    courseUrl: `${HI}/lesson/large-blobs/youtube`,
  },
  leetcode: {
    unit: '10',
    unitTitle: 'Long Running Tasks',
    practiceUrl: `${HI}/practice/long-running-tasks/leetcode`,
    reviewUrl: `${HI}/lesson/long-running-tasks/review-leetcode`,
    courseUrl: `${HI}/lesson/long-running-tasks/review-leetcode`,
  },
  'web-crawler': {
    unit: '10',
    unitTitle: 'Long Running Tasks',
    courseUrl: `${HI}/lesson/long-running-tasks/web-crawler`,
  },
  yelp: {
    unit: '11',
    unitTitle: 'Proximity Services',
    practiceUrl: `${HI}/practice/proximity-services/yelp`,
    reviewUrl: `${HI}/lesson/proximity-services/review-yelp`,
    courseUrl: `${HI}/lesson/proximity-services/review-yelp`,
  },
  uber: {
    unit: '11',
    unitTitle: 'Proximity Services',
    courseUrl: `${HI}/lesson/proximity-services/uber`,
  },
  'fb-news-feed': {
    unit: '12',
    unitTitle: 'Final Designs',
    practiceUrl: `${HI}/practice/capstone/fb-news-feed`,
    reviewUrl: `${HI}/lesson/capstone/review-fb-news-feed`,
    courseUrl: `${HI}/lesson/capstone/review-fb-news-feed`,
  },
  'metrics-monitoring': {
    unit: '12',
    unitTitle: 'Final Designs',
    courseUrl: `${HI}/lesson/capstone/metrics-monitoring`,
  },
}

export function designSourceBadge(d: { id: string; access: string }): string {
  const hi = HI_COURSE_BY_DESIGN[d.id]
  if (hi) return `HI Unit ${hi.unit}`
  return d.access !== 'derive' ? 'Hello Interview' : 'Derive yourself'
}

export function primaryHiUrl(d: { id: string; link?: string }): string | null {
  const hi = HI_COURSE_BY_DESIGN[d.id]
  return hi?.practiceUrl ?? hi?.courseUrl ?? (d.link || null)
}
