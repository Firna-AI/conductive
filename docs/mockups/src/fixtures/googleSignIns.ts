/**
 * The Google account of Cal's one Google sign-in, as Antigravity reported
 * it. The Worker keeps the sign-in encrypted, gives it to each Antigravity
 * turn of Cal in every workspace, and shows only this email.
 */
export const googleAccountEmail = 'cal.moore@gmail.com'

/**
 * The address of Google's sign-in page that Antigravity gave for the
 * sign-in of Cal. Only the browser of Cal gets it, and the chat history
 * never holds it.
 */
export const googleSignInAddress =
  'https://accounts.google.com/o/oauth2/v2/auth?response_type=code&access_type=offline&state=b7Kq2v'

/** The code from Google's page that Cal pasted, which Google did not accept. */
export const pastedGoogleCode = '4/1AVMBsJhXq7dLm2pR9tWzK0cE'

/**
 * The causes of a sign-in that failed, as the Worker gives them: in the
 * cloud computer of a workspace, Antigravity did not install, and a
 * sign-in computer did not start.
 */
export const googleSignInCauses = {
  workspace: "Antigravity didn't install in the cloud computer.",
  computer: "The cloud computer for the sign-in didn't start.",
} as const
