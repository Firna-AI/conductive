import { orgPath } from './api'

export function sectionsPath(orgId: string): string {
  return `${orgPath(orgId)}/sections`
}
export function sectionPath(orgId: string, sectionId: string): string {
  return `${sectionsPath(orgId)}/${encodeURIComponent(sectionId)}`
}

export interface Section {
  id: string
  orgId: string
  name: string
  position: number
  isDefault: boolean
  collapsed: boolean
}
/** @internal Exported for tests and the dev pages. */
export interface SectionsResponse {
  sections: readonly Section[]
}
/** @internal Exported for the dev pages. */
export interface SectionResponse {
  section: Section
}
