import type { ReactNode } from 'react'
import { antigravityPaths, newWorkspaceSignInLinks } from '../antigravityPaths'
import { computerSignInSteps } from '../components/chat/googleSignInCopy'
import { defined } from '../defined'
import { googleSignInCard } from '../entries/components/chat/GoogleSignInCard.mockup'
import { geminiChoice, type ModelChoice } from '../fixtures/agents'
import {
  googleAccountEmail,
  googleSignInCauses,
} from '../fixtures/googleSignIns'

/**
 * The Google sign-in of New workspace (Antigravity decisions 6 and 8 C):
 * none while the model of the first message is not a Gemini model, or a
 * step of the Google sign-in of a person without one. The notice of the
 * missing login offers Sign in to Google, which starts a sign-in computer,
 * because no workspace exists yet.
 */
export const newWorkspaceGoogleStates = [
  'none',
  ...computerSignInSteps,
] as const

export type NewWorkspaceGoogle = (typeof newWorkspaceGoogleStates)[number]

/** The model of the first message: Gemini 4 Neon High during the sign-in. */
export function googleChoiceOf(
  google: NewWorkspaceGoogle,
  choice: ModelChoice,
): ModelChoice {
  return google === 'none' ? choice : geminiChoice
}

/**
 * Whether the first message waits for the Google sign-in: Send stays off
 * until the sign-in is done, and no message waits for it.
 */
export function googleWaits(google: NewWorkspaceGoogle): boolean {
  return google !== 'none' && google !== 'done'
}

/**
 * Where Send leads after the sign-in: the first turn of the new workspace
 * on Gemini 4 Neon High, which runs on the one Google sign-in.
 */
export function googleSendTo(google: NewWorkspaceGoogle): string | undefined {
  return google === 'done' ? antigravityPaths.secondWorkspace : undefined
}

/**
 * The notice of the missing Google sign-in over the composer, then the
 * card with the steps of the sign-in computer, which only the person sees.
 * The draft stays in the composer during the sign-in.
 */
export function googleNotice(google: NewWorkspaceGoogle): ReactNode {
  if (google === 'none') return null
  return (
    <googleSignInCard.Component
      email={googleAccountEmail}
      key="google-sign-in"
      links={newWorkspaceSignInLinks}
      model={geminiChoice.model}
      moklyInstance="google-sign-in-card"
      step={google}
      {...defined({
        cause: google === 'failed' ? googleSignInCauses.computer : undefined,
      })}
    />
  )
}
