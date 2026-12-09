import { paths } from './paths'

/**
 * The pages of the diff of AddressForm.tsx, by the lines that it shows:
 * Git's hunks, some lines of a gap after one press on a gap button, and
 * the whole file after Expand all.
 */
export const diffPaths = {
  hunks: paths.diff,
  someLines: `${paths.diff}/some-lines`,
  wholeFile: `${paths.diff}/whole-file`,
} as const
