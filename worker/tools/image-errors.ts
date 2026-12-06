import { HttpError } from '../http'

const errors = {
  invalid_input: [400, 'OpenAI refused the image input. Check the inputs.'],
  image_refused: [400, 'OpenAI refused the image under its content rules.'],
  image_login_required: [
    403,
    'Connect a Codex login with an OpenAI API key or ChatGPT sign-in to make images.',
  ],
  image_login_refused: [
    403,
    'OpenAI refused the image login. Check the Codex login.',
  ],
  image_rate_limited: [429, 'OpenAI limited the image login. Try again later.'],
  image_upstream_unavailable: [
    502,
    'OpenAI could not make the image. Try again.',
  ],
  image_model_unavailable: [
    502,
    'The image model is not available. A retry does not help.',
  ],
  image_login_renewed: [
    409,
    'The image login was renewed. Send the image call again.',
  ],
} as const

export function imageError(code: keyof typeof errors, detail?: string) {
  const [status, message] = errors[code]
  return new HttpError(status, code, detail ?? message)
}
